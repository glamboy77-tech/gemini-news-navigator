
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { GroundingSource } from "./types";

const MODEL_NAME = 'gemini-3-flash-preview';

export const fetchNewsWithGemini = async (query: string): Promise<{ text: string; sources: GroundingSource[] }> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing. Please ensure it is configured.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `다음 주제에 관한 최신 뉴스를 검색하고 한국어로 요약해줘: ${query}. 
      내용은 간결하면서도 핵심을 짚어야 하며, 반드시 최신 정보를 반영해야 해.`,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.7,
        topP: 0.95,
      },
    });

    const text = response.text || "해당 주제에 대한 최신 정보를 찾을 수 없습니다.";
    
    // Extract grounding sources
    const sources: GroundingSource[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web && chunk.web.uri && chunk.web.title) {
          // Avoid duplicates
          if (!sources.find(s => s.uri === chunk.web.uri)) {
            sources.push({
              title: chunk.web.title,
              uri: chunk.web.uri
            });
          }
        }
      });
    }

    return { text, sources };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
