
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { GeminiModel } from "../types";

const API_KEY = process.env.API_KEY || '';

export class GeminiService {
  private getAI() {
    return new GoogleGenAI({ apiKey: API_KEY });
  }

  async *streamChat(modelName: string, message: string, useSearch: boolean) {
    const ai = this.getAI();
    const config: any = {
      systemInstruction: "你是一个经过赛博强化的 AI 助手。请提供准确的数据。如果使用了搜索功能，请务必引用来源。请使用中文进行交流。",
    };

    if (useSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    const result = await ai.models.generateContentStream({
      model: modelName,
      contents: message,
      config
    });
    
    for await (const chunk of result) {
      const response = chunk as GenerateContentResponse;
      yield {
        text: response.text,
        grounding: response.candidates?.[0]?.groundingMetadata?.groundingChunks
          ?.filter((chunk: any) => chunk.web)
          .map((chunk: any) => ({ uri: chunk.web.uri, title: chunk.web.title }))
      };
    }
  }

  async generateImage(prompt: string) {
    const ai = this.getAI();
    const response = await ai.models.generateContent({
      model: GeminiModel.IMAGE,
      contents: { parts: [{ text: prompt }] }
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("未返回图像数据");
  }
}

export const geminiService = new GeminiService();
