import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * AI Chat API endpoint.
 * Uses Gemini as the primary provider. Falls back to OpenAI if
 * GEMINI_API_KEY is not set but OPENAI_API_KEY is available.
 */
export async function POST(request: NextRequest) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Invalid messages format" },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    if (!geminiKey && !openaiKey) {
      return NextResponse.json(
        { error: "AI service is not configured. Please set GEMINI_API_KEY." },
        { status: 503 }
      );
    }

    // --- Gemini (primary) ---
    if (geminiKey) {
      try {
        const genAI = new GoogleGenerativeAI(geminiKey);
        const model = genAI.getGenerativeModel({
          model: "gemini-2.5-flash",
          generationConfig: { temperature: 0.7, maxOutputTokens: 800 },
        });

        // Convert messages array into Gemini chat history
        const history = messages.slice(0, -1).map((m: { role: string; content: string }) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        }));

        const lastMessage = messages[messages.length - 1];
        const chat = model.startChat({ history });
        const result = await chat.sendMessage(lastMessage.content);
        const reply = result.response.text();

        return NextResponse.json({ reply });
      } catch (err) {
        console.error("Gemini API error:", err);
        // If OpenAI is also available, fall through to it
        if (!openaiKey) {
          return NextResponse.json(
            { error: "AI service error" },
            { status: 500 }
          );
        }
        // else fall through to OpenAI
      }
    }

    // --- OpenAI (fallback) ---
    if (openaiKey) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages,
          max_tokens: 500,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error("OpenAI API error:", error);
        return NextResponse.json(
          { error: "AI service error" },
          { status: 500 }
        );
      }

      const data = await response.json();
      return NextResponse.json({
        reply: data.choices[0].message.content,
      });
    }

    return NextResponse.json(
      { error: "All AI providers failed" },
      { status: 500 }
    );
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
