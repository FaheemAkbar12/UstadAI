import { NextRequest, NextResponse } from "next/server";

// Urdu text-to-speech for the kids section using Gemini TTS.
// Devices without an Urdu/Hindi voice installed cannot render Urdu script
// (English voices stay silent on Arabic script), so the client asks this
// route for real Urdu speech and plays it as a WAV file.

const MODEL = "gemini-2.5-flash-preview-tts";
const VOICE = "Leda"; // youthful, warm — suits children's content
const MAX_TEXT_CHARS = 800;

// Lets the client know whether cloud Urdu TTS is configured (banner UI).
export async function GET() {
  return NextResponse.json({ configured: !!process.env.GEMINI_API_KEY });
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY not configured" },
        { status: 503 }
      );
    }

    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }
    const trimmed = text.slice(0, MAX_TEXT_CHARS);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  // Style direction (documented Gemini TTS pattern); the model
                  // speaks only the transcript that follows the instruction.
                  text: `Speak the following text clearly, warmly, and naturally, like a friendly teacher talking to a young child. If the text is in Urdu, speak it in Pakistani Urdu. If it contains English words or letters, pronounce them naturally in English. Text: ${trimmed}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } },
            },
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(`[kids/tts] Gemini error ${res.status}:`, errText.slice(0, 300));
      return NextResponse.json({ error: "TTS synthesis failed" }, { status: 502 });
    }

    const data = await res.json();
    const inline = data?.candidates?.[0]?.content?.parts?.find(
      (p: { inlineData?: { data?: string } }) => p?.inlineData?.data
    )?.inlineData;

    if (!inline?.data) {
      return NextResponse.json(
        { error: "No audio in Gemini response" },
        { status: 502 }
      );
    }

    // Gemini returns raw PCM (16-bit mono @ 24kHz) — wrap it in a WAV
    // container so the browser can play it directly.
    const pcm = Buffer.from(inline.data, "base64");
    // Copy into a plain Uint8Array (TS BodyInit accepts it directly)
    const wav = new Uint8Array(pcmToWav(pcm, 24000));

    return new NextResponse(wav, {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        // Audio for a given phrase is interchangeable — let the browser
        // cache serve repeat taps instantly.
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch (err: unknown) {
    console.error("[kids/tts] error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** Wrap raw 16-bit mono PCM in a WAV container header. */
function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28); // byte rate (16-bit mono)
  header.writeUInt16LE(2, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample
  header.write("data", 36, "ascii");
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
