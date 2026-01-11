
import { GoogleGenAI, Type } from "@google/genai";
import { TranslationResult } from "../types";
import { Topic } from "../topics";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export interface TopicLesson {
  translatedTitle: string;
  grammarExplanation: string;
  vocabulary: Array<{
    original: string;
    translated: string;
    pronunciation: string;
  }>;
  practicePhrase: string;
}

export const translateText = async (
  text: string,
  targetLanguage: string
): Promise<TranslationResult> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate the following text into ${targetLanguage}. 
      Provide the translation, a brief explanation if there are interesting nuances, 
      the pronunciation, and any relevant cultural context.
      
      Text to translate: "${text}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            translatedText: { type: Type.STRING },
            explanation: { type: Type.STRING },
            culturalContext: { type: Type.STRING },
            pronunciation: { type: Type.STRING },
          },
          required: ["translatedText"],
        },
      },
    });

    return JSON.parse(response.text || '{}') as TranslationResult;
  } catch (error) {
    console.error("Translation error:", error);
    throw new Error("Failed to translate text.");
  }
};

export const translateTopicsBatch = async (topics: Topic[], targetLanguage: string): Promise<any[]> => {
  try {
    const topicTitles = topics.map(t => t.title).join(", ");
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate the following lesson titles and their categories into ${targetLanguage}.
      Titles: ${topicTitles}
      
      Return a JSON array of objects, each with:
      1. originalTitle: (The English title)
      2. translatedTitle: (Title in ${targetLanguage})
      3. translatedCategory: (Category in ${targetLanguage})
      4. nativeScript: (Title in native script if different)`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              originalTitle: { type: Type.STRING },
              translatedTitle: { type: Type.STRING },
              translatedCategory: { type: Type.STRING },
              nativeScript: { type: Type.STRING },
            },
            required: ["originalTitle", "translatedTitle", "translatedCategory"]
          }
        },
      },
    });
    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("Batch translation error:", error);
    return [];
  }
};

export const generateLesson = async (topic: Topic, targetLanguage: string): Promise<TopicLesson> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Create a structured language lesson for the topic "${topic.title}" in ${targetLanguage}.
      The English grammar context for this topic is: "${topic.grammar}".
      The English vocabulary list is: ${topic.vocab.join(", ")}.
      
      Generate a response in JSON format including:
      1. translatedTitle: The title translated to ${targetLanguage}.
      2. grammarExplanation: A detailed explanation of how the grammar point (${topic.grammar}) works in ${targetLanguage}.
      3. vocabulary: An array of objects with 'original' (English), 'translated' (${targetLanguage} native script), and 'pronunciation'.
      4. practicePhrase: A common useful phrase in ${targetLanguage} related to this topic.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            translatedTitle: { type: Type.STRING },
            grammarExplanation: { type: Type.STRING },
            vocabulary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  translated: { type: Type.STRING },
                  pronunciation: { type: Type.STRING },
                }
              }
            },
            practicePhrase: { type: Type.STRING },
          },
          required: ["translatedTitle", "grammarExplanation", "vocabulary", "practicePhrase"],
        },
      },
    });

    return JSON.parse(response.text || '{}') as TopicLesson;
  } catch (error) {
    console.error("Lesson generation error:", error);
    throw new Error("Failed to generate lesson.");
  }
};

export const getLanguageFunFact = async (languageName: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Tell me a single, fascinating, short fun fact about the ${languageName} language. Keep it to one sentence.`,
    });
    return response.text || "Languages are the bridges of human connection.";
  } catch {
    return "Fascinating facts are waiting to be discovered.";
  }
};
