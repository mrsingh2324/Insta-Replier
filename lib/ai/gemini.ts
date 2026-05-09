import { buildSystemPrompt } from "./prompt-builder";
import { prisma } from "@/lib/db/prisma";
import { getLastNMessages } from "@/lib/instagram/conversations";
import type { Business } from "@prisma/client";
import type { AIReplyResult } from "@/types";

const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-1.5-flash";

type GeminiPart = { text: string };
type GeminiContent = {
  role: "user" | "model";
  parts: GeminiPart[];
};

function extractJson(text: string): string {
  const clean = text.replace(/```json\s*|\s*```/g, "").trim();
  const firstBrace = clean.indexOf("{");
  const lastBrace = clean.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) return clean;
  return clean.slice(firstBrace, lastBrace + 1);
}

export async function getAIReply(
  message: string,
  business: Business,
  conversationId: string
): Promise<AIReplyResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("AI reply failed: GEMINI_API_KEY is not configured");
    return {
      text: "I'd like to connect you with our team.",
      confidence: 0
    };
  }

  const [recent, faqs] = await Promise.all([
    getLastNMessages(conversationId, 5),
    prisma.fAQ.findMany({ where: { businessId: business.id, isActive: true } })
  ]);

  const systemPrompt = buildSystemPrompt(business, faqs);
  const contents: GeminiContent[] = [
    ...recent.map((m) => ({
      role: m.direction === "INBOUND" ? ("user" as const) : ("model" as const),
      parts: [{ text: m.content }]
    })),
    {
      role: "user",
      parts: [{ text: message }]
    }
  ];

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          },
          contents,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 300,
            responseMimeType: "application/json"
          }
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(extractJson(raw));

    return {
      text: String(parsed.reply ?? ""),
      confidence: Number(parsed.confidence ?? 0.5)
    };
  } catch (err) {
    console.error("AI reply failed:", err);
    return {
      text: "I'd like to connect you with our team.",
      confidence: 0
    };
  }
}
