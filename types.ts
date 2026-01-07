
export enum Role {
  USER = 'user',
  MODEL = 'model'
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  imageUrl?: string;
  groundingUrls?: { uri: string; title: string }[];
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  model: string;
  lastActive: number;
}

export enum GeminiModel {
  FLASH = 'gemini-3-flash-preview',
  PRO = 'gemini-3-pro-preview',
  IMAGE = 'gemini-2.5-flash-image'
}
