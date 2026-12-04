// Your mission, in one file. This is the first place to personalize: who the
// app is for, what they're learning, what the practice looks like, and which
// features (src/features/) are turned on. Nothing here needs a restart beyond
// the usual dev-server reload.

export type Level = "beginner" | "intermediate" | "advanced";
export type QuestionType = "multiple_choice" | "fill_in" | "short_answer" | "scenario" | "flashcard";
export type MaterialKind = "text" | "photo" | "pdf";
export type FeedbackTone = "encouraging" | "direct" | "playful";

export interface MissionConfig {
  appName: string;
  tagline: string;
  learner: { name: string; persona: string; goal: string }; // screen 1
  topic: string;
  level: Level; // screen 1
  material: { kinds: MaterialKind[]; prompt: string; examples: string }; // screen 2
  practice: { questionTypes: QuestionType[]; count: number }; // screen 3
  feedback: { tone: FeedbackTone }; // screen 4
  features: string[]; // ids from src/features
  theme: { accent: string; headingFont?: string };
}

export const mission: MissionConfig = {
  appName: "Rasin 🌿",
  tagline: "Connect with your Haitian roots, one discovery at a time.",
  learner: {
    name: "Jerry",
    persona: "a beginner who enjoys music, food, and family stories",
    goal: "I want to feel closer to my Haitian roots and understand my family's history, food, and music.",
  },
  topic: "Haitian Creole culture",
  level: "beginner",
  material: {
    kinds: ["text"],
    prompt: "What are you studying?",
    examples: "Haitian history, food, music, and everyday Creole phrases",
  },
  practice: { questionTypes: ["multiple_choice"], count: 5 },
  feedback: { tone: "encouraging" },
  features: ["show-hint"],
  theme: { accent: "#C0392B" },
};
