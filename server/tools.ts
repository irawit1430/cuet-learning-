import { FunctionDeclaration, Type } from "@google/genai";

export const generateMcqTool: FunctionDeclaration = {
  name: "generate_mcq",
  description: "Creates dynamic multiple-choice questions for a specific topic and difficulty.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      topic: {
        type: Type.STRING,
        description: "The topic for the MCQ (e.g., 'Photosynthesis', 'Calculus').",
      },
      difficulty: {
        type: Type.STRING,
        description: "The difficulty level: 'easy', 'medium', or 'hard'.",
      },
    },
    required: ["topic", "difficulty"],
  },
};

export const evaluateUserAnswerTool: FunctionDeclaration = {
  name: "evaluate_user_answer",
  description: "Grades subjective answers and provides feedback based on the correct concept.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      user_answer: {
        type: Type.STRING,
        description: "The answer provided by the student.",
      },
      correct_concept: {
        type: Type.STRING,
        description: "The core concept or correct answer to evaluate against.",
      },
    },
    required: ["user_answer", "correct_concept"],
  },
};

export const fetchSyllabusTopicTool: FunctionDeclaration = {
  name: "fetch_syllabus_topic",
  description: "Retrieves specific topics from the syllabus (e.g., pulling exact concepts for CUET MCA 2026 preparation).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      subject: {
        type: Type.STRING,
        description: "The subject to fetch the syllabus for (e.g., 'Mathematics', 'Computer Science').",
      },
    },
    required: ["subject"],
  },
};

export const allTools = [
  generateMcqTool,
  evaluateUserAnswerTool,
  fetchSyllabusTopicTool,
];

// Mock implementations of the tools
export const toolHandlers: Record<string, (args: any) => Promise<any>> = {
  generate_mcq: async ({ topic, difficulty }) => {
    console.log(`[Tool] Generating ${difficulty} MCQ for ${topic}`);
    // In a real app, this might query a database or use another specialized prompt
    return {
      question: `What is the main principle of ${topic}?`,
      options: ["Option A", "Option B", "Option C", "Option D"],
      answer: "Option A",
      explanation: `This is a dynamically generated ${difficulty} question for ${topic}.`
    };
  },
  
  evaluate_user_answer: async ({ user_answer, correct_concept }) => {
    console.log(`[Tool] Evaluating answer: "${user_answer}" against "${correct_concept}"`);
    // Mock evaluation logic
    const isCorrect = user_answer.toLowerCase().includes(correct_concept.toLowerCase().split(' ')[0]);
    return {
      score: isCorrect ? 100 : 50,
      feedback: isCorrect 
        ? "Great job! You grasped the core concept." 
        : `You missed the mark. Focus on understanding that ${correct_concept}.`,
      isCorrect
    };
  },
  
  fetch_syllabus_topic: async ({ subject }) => {
    console.log(`[Tool] Fetching syllabus for ${subject}`);
    // Mock syllabus retrieval
    const syllabusDb: Record<string, string[]> = {
      "Computer Science": ["Data Structures", "Algorithms", "Operating Systems", "Databases"],
      "Mathematics": ["Calculus", "Linear Algebra", "Probability", "Discrete Math"]
    };
    return {
      subject,
      topics: syllabusDb[subject] || ["General Topic 1", "General Topic 2"]
    };
  }
};
