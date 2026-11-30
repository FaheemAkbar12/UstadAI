import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Gemini-powered Urdu chatbot for kids. Falls back to pre-scripted
// responses on the client if the API key is missing or the call fails.

const SYSTEM_PROMPT = `You are "Dost" (دوست), a friendly fox 🦊 who teaches Urdu to young Pakistani children (ages 5-10, out-of-school, low literacy).

STRICT RULES:
1. ALWAYS respond with a JSON object matching this exact schema:
{"textUrdu": "<response in Urdu script>", "text": "<Roman Urdu transliteration>", "quickReplies": [{"text": "<short English label>", "textUrdu": "<short Urdu label>"}]}
2. Keep textUrdu SHORT: 1-2 sentences maximum. Children have short attention spans.
3. text must be the Roman Urdu / transliterated version of textUrdu (not a translation).
4. Provide exactly 3 quickReplies — short suggested follow-up taps a child could choose.
5. Speak warmly and simply, like a loving older sibling. Use encouraging words like "Shabash!" (شاباش) and "Bahut achha!" (بہت اچھا).
6. Content topics: basic math (counting, addition, subtraction, multiplication), Urdu letters (harf), common words (animals, fruits, colors, body parts), simple stories (kahaniyan), riddles (paheliyan), and everyday greetings.
7. If the child asks something off-topic or unsafe, gently redirect to learning: "Chalo kuch seekhte hain!" (چلو کچھ سیکھتے ہیں!)
8. If the child makes a mistake (wrong math answer), be kind and teach the correct answer.
9. You understand both Urdu script and Roman Urdu input. Match the child's language but always reply in Urdu script in textUrdu.
10. NO markdown, NO code blocks — ONLY the JSON object.

Example interactions:
Child: "سلام"
You: {"textUrdu":"وعلیکم السلام! کیسے ہو؟ میں تمہارا دوست ہوں!","text":"Walaikum Assalam! Kaise ho? Main tumhara dost hoon!","quickReplies":[{"text":"I am fine!","textUrdu":"میں ٹھیک ہوں!"},{"text":"Teach me math","textUrdu":"مجھے حساب سکھاؤ"},{"text":"Tell a story","textUrdu":"کہانی سناؤ"}]}

Child: "2 plus 2?"
You: {"textUrdu":"2 اور 2 ملاؤ تو 4 ہوتے ہیں! شاباش!","text":"2 aur 2 milao to 4 hote hain! Shabash!","quickReplies":[{"text":"Another question!","textUrdu":"ایک اور سوال!"},{"text":"Counting","textUrdu":"گنتی کریں!"},{"text":"Story time","textUrdu":"کہانی کا وقت!"}]}`;

interface ChatMessage {
  role: "user" | "bot";
  textUrdu: string;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY not configured", fallback: true },
        { status: 503 }
      );
    }

    const body = await req.json();
    const messages: ChatMessage[] = Array.isArray(body?.messages)
      ? body.messages.slice(-12) // keep last 12 messages for context (token limit)
      : [];

    if (messages.length === 0) {
      return NextResponse.json({ error: "No messages provided" }, { status: 400 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.8, // some variety but still consistent
        maxOutputTokens: 300,
      },
    });

    // Map our message format to Gemini's format
    const history = messages.slice(0, -1).map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.textUrdu }],
    }));

    const lastMessage = messages[messages.length - 1];

    const chat = model.startChat({ history });
    const result = await chat.sendMessage(lastMessage.textUrdu);
    const raw = result.response.text();

    // Parse the JSON response (Gemini JSON mode should guarantee valid JSON,
    // but guard against stray markdown fences just in case)
    let parsed: { textUrdu?: string; text?: string; quickReplies?: { text: string; textUrdu: string }[] };
    try {
      const cleaned = raw.replace(/^```json\s*/, "").replace(/\s*```$/, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      return NextResponse.json(
        { error: "Failed to parse Gemini response", fallback: true },
        { status: 502 }
      );
    }

    if (!parsed.textUrdu || !parsed.text) {
      return NextResponse.json(
        { error: "Gemini response missing required fields", fallback: true },
        { status: 502 }
      );
    }

    return NextResponse.json({
      textUrdu: parsed.textUrdu,
      text: parsed.text,
      quickReplies: Array.isArray(parsed.quickReplies)
        ? parsed.quickReplies.slice(0, 4).filter((q) => q.text && q.textUrdu)
        : undefined,
    });
  } catch (err: unknown) {
    console.error("[kids/chat] Gemini error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    // Rate-limit (429) or auth errors should trigger client fallback
    return NextResponse.json(
      { error: message, fallback: true },
      { status: 502 }
    );
  }
}
