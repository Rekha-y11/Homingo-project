import "server-only";

import { GoogleGenAI } from "@google/genai";

export function getGeminiClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured");
    }

    return new GoogleGenAI({ apiKey });
}

export const GEMINI_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.7-flash",
    "gemini-3.8-flash",
] as const;

export const GEMINI_MODEL = GEMINI_MODELS[0];