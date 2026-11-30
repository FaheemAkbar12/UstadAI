/**
 * AI Assistant logic for Q&A and lecture note generation.
 * Uses OpenAI-compatible API when available.
 */

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface NoteBlock {
  type: "heading" | "subheading" | "bullet" | "definition" | "keypoint";
  content: string;
  term?: string;
}

// System prompts
const QA_SYSTEM_PROMPT = `You are an AI teaching assistant in a live classroom. 
You help students understand the lecture content by answering their questions clearly and concisely.
Keep responses brief (2-3 sentences) and educational. Reference the lecture context when possible.`;

/**
 * Send a chat message to the AI assistant
 */
export async function chatWithAI(
  messages: ChatMessage[],
  lectureContext?: string
): Promise<string> {
  const contextMsg = lectureContext
    ? `Current lecture topic: ${lectureContext}\n\n`
    : "";

  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [
        { role: "system", content: QA_SYSTEM_PROMPT },
        { role: "user", content: contextMsg + messages[messages.length - 1].content },
      ],
    }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({ error: "AI service unavailable" }));
    throw new Error(data.error || "Failed to reach AI assistant");
  }

  const data = await response.json();
  return data.reply;
}

/**
 * Structure raw transcript into organized notes
 */
export async function structureNotes(transcript: string): Promise<NoteBlock[]> {
  const response = await fetch("/api/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript }),
  });

  if (!response.ok) {
    throw new Error("Failed to structure notes");
  }

  const data = await response.json();
  return data.notes;
}

/**
 * Generate a summary of the lecture
 */
export async function generateSummary(notes: NoteBlock[]): Promise<string> {
  const notesText = notes.map((n) => n.content).join("\n");
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: [
        { role: "system", content: "Summarize these lecture notes in 3-5 bullet points." },
        { role: "user", content: notesText },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to generate summary");
  }

  const data = await response.json();
  return data.reply;
}
