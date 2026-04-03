import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import next from 'next';
import { agentRuntime } from './server/agent';

dotenv.config();

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const PORT = process.env.PORT || 3000;

app.prepare().then(() => {
  const server = express();

  server.use(cors());
  server.use(express.json());

  // The Gateway (Central Control Plane)
  server.post('/api/chat', async (req, res) => {
    const { sessionId, userId, message } = req.body;

    if (!sessionId || !userId || !message) {
      return res.status(400).json({ error: 'Missing required fields: sessionId, userId, message' });
    }

    // Set up Server-Sent Events (SSE) for streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      await agentRuntime.handleChatRequest(sessionId, userId, message, (chunk) => {
        // Stream chunks back to the frontend
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      });

      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error) {
      console.error('Error in /api/chat:', error);
      res.write(`data: ${JSON.stringify({ error: 'Internal Server Error' })}\n\n`);
      res.end();
    }
  });

  // Health check endpoint
  server.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  // Handle all other routes with Next.js
  server.all('*', (req, res) => {
    return handle(req, res);
  });

  // Start the server
  server.listen(PORT, () => {
    console.log(`Gateway Server running on port ${PORT}`);
  });
});
