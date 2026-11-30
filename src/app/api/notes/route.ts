import { NextRequest, NextResponse } from "next/server";

/**
 * AI Notes API endpoint
 * Structures raw transcript into organized lecture notes.
 * Uses OpenAI when available, falls back to rule-based structuring.
 */
export async function POST(request: NextRequest) {
  try {
    const { transcript } = await request.json();

    if (!transcript || typeof transcript !== "string") {
      return NextResponse.json(
        { error: "Invalid transcript" },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;

    // If OpenAI API key is available, use it for better structuring
    if (apiKey) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are an AI note-taker for live lectures. Given a transcript, create structured JSON notes.
Return a JSON array of objects with these fields:
- "type": one of "heading", "subheading", "bullet", "definition", "keypoint"
- "content": the note text
- "term": only for definitions, the term being defined

Example: [{"type":"heading","content":"Topic Name"},{"type":"bullet","content":"A key point"},{"type":"definition","content":"A definition","term":"The Term"}]

Return ONLY the JSON array, no markdown code blocks.`,
            },
            { role: "user", content: transcript },
          ],
          max_tokens: 1000,
          temperature: 0.3,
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
      const content = data.choices[0].message.content;

      // Parse the JSON response
      let notes;
      try {
        notes = JSON.parse(content);
      } catch {
        // If parsing fails, use rule-based approach
        notes = structureTranscript(transcript);
      }

      return NextResponse.json({ notes });
    }

    // Fallback: rule-based structuring
    const notes = structureTranscript(transcript);
    return NextResponse.json({ notes });
  } catch (error) {
    console.error("Notes API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Rule-based transcript structuring
 * Creates organized notes from raw text
 */
function structureTranscript(transcript: string) {
  const sentences = transcript
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15);

  const notes: Array<{
    type: string;
    content: string;
    term?: string;
  }> = [];

  // Add heading
  notes.push({ type: "heading", content: "Lecture Notes" });

  // Topic detection keywords
  const topicKeywords = [
    "today", "now let", "let's", "moving on", "next", "second",
    "first", "finally", "another", "different", "new topic",
  ];

  const definitionKeywords = [
    "is defined as", "means", "refers to", "is called",
    "we call", "known as", "is a", "are",
  ];

  let currentTopic = 1;

  sentences.forEach((sentence, idx) => {
    const lower = sentence.toLowerCase();

    // Check if this is a new topic
    const isNewTopic = topicKeywords.some((kw) => lower.startsWith(kw));
    if (isNewTopic || idx % 4 === 0) {
      notes.push({
        type: "subheading",
        content: `Topic ${currentTopic}: ${extractTopicName(sentence)}`,
      });
      currentTopic++;
    }

    // Check if this is a definition
    const defKeyword = definitionKeywords.find((kw) => lower.includes(kw));
    if (defKeyword && sentence.length < 150) {
      const parts = sentence.split(defKeyword);
      if (parts.length === 2) {
        notes.push({
          type: "definition",
          term: parts[0].trim().split(" ").slice(-3).join(" "),
          content: parts[1].trim(),
        });
        return;
      }
    }

    // Check if this is a key point
    const isKeyPoint = lower.includes("important") || lower.includes("key") ||
      lower.includes("remember") || lower.includes("crucial");
    if (isKeyPoint) {
      notes.push({ type: "keypoint", content: sentence });
      return;
    }

    // Default: bullet point
    if (sentence.length > 20) {
      notes.push({ type: "bullet", content: sentence });
    }
  });

  return notes;
}

function extractTopicName(sentence: string): string {
  // Try to extract a meaningful topic name from the sentence
  const words = sentence.split(" ").slice(0, 5);
  return words.join(" ").replace(/^(today|now|let|let's|first|second|next)\s*/i, "").trim() || "Discussion";
}
