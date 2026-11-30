"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getKidProfile, KidProfile } from "@/lib/kids/progress";
import { isTTSAvailable, hasUrduVoice } from "@/lib/kids/chatbot";
import { ArrowLeft, Star, Flame, VolumeX, ExternalLink } from "lucide-react";

interface KidsLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export default function KidsLayout({ children, title }: KidsLayoutProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<KidProfile | null>(null);
  const [ttsBlocked, setTtsBlocked] = useState(false);
  const [noUrduVoice, setNoUrduVoice] = useState(false);
  const [cloudTts, setCloudTts] = useState(false);

  useEffect(() => {
    const p = getKidProfile();
    if (!p) {
      router.push("/kids");
      return;
    }
    setProfile(p);
  }, [router]);

  useEffect(() => {
    // Check TTS availability after a delay (voices need time to load).
    // cloudRef avoids a stale closure: the scheduled timers must see the
    // cloud-TTS result that arrives after this effect ran.
    const cloudRef = { current: false };
    const check = () => {
      const localOk = isTTSAvailable();
      // With server-side Urdu TTS configured, missing local voices are fine
      setTtsBlocked(!localOk && !cloudRef.current);
      setNoUrduVoice(localOk && !hasUrduVoice());
    };

    // Discover whether server-side Urdu TTS (Gemini) is configured
    fetch("/api/kids/tts")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.configured) {
          cloudRef.current = true;
          setCloudTts(true);
          check(); // re-evaluate banners now that we know
        }
      })
      .catch(() => {});

    const timer1 = setTimeout(check, 1000);
    const timer2 = setTimeout(check, 3000);
    return () => { clearTimeout(timer1); clearTimeout(timer2); };
  }, []);

  // Warm up speech synthesis on first interaction (browsers require user gesture)
  const warmupSpeech = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      // Trigger voice loading
      window.speechSynthesis.getVoices();
      // Silent warm-up utterance (a space — silent, unlike "" which
      // fires error events in some Chrome versions)
      const warmup = new SpeechSynthesisUtterance(" ");
      warmup.volume = 0;
      window.speechSynthesis.speak(warmup);
    }
  }, []);

  useEffect(() => {
    // Warm up on first user interaction
    const events = ["click", "touchstart", "keydown"];
    const handler = () => {
      warmupSpeech();
      events.forEach((e) => document.removeEventListener(e, handler));
    };
    events.forEach((e) => document.addEventListener(e, handler, { once: true }));
    return () => events.forEach((e) => document.removeEventListener(e, handler));
  }, [warmupSpeech]);

  if (!profile) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50 to-green-50">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-md border-b-2 border-yellow-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link
                href="/kids/dashboard"
                className="p-2 text-orange-400 hover:text-orange-600 rounded-xl hover:bg-orange-50 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="flex items-center gap-2">
                <span className="text-2xl">🦊</span>
                <div>
                  <h1 className="font-extrabold text-gray-800 text-sm leading-tight">
                    {title || "Ustaad AI Kids"}
                  </h1>
                  <p className="text-xs text-gray-500">Hi, {profile.name}!</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-yellow-100 px-3 py-1.5 rounded-full">
                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                <span className="font-extrabold text-yellow-700 text-sm">{profile.stars}</span>
              </div>
              <div className="flex items-center gap-1.5 bg-orange-100 px-3 py-1.5 rounded-full">
                <Flame className="w-4 h-4 text-orange-500" />
                <span className="font-extrabold text-orange-700 text-sm">{profile.streak}</span>
              </div>
              <div className="bg-purple-100 px-3 py-1.5 rounded-full">
                <span className="font-extrabold text-purple-700 text-sm">Lv.{profile.level}</span>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* TTS blocked warning banner */}
        {ttsBlocked && (
          <div className="mb-4 bg-amber-50 border-2 border-amber-300 rounded-2xl p-3 flex items-start gap-3">
            <VolumeX className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-bold text-amber-700">Voice not working?</p>
              <p className="text-xs text-amber-600">
                Speech is blocked in this view. Open the page directly in your browser:
              </p>
              <a
                href="/kids"
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1 mt-1 text-xs font-bold text-amber-700 bg-amber-100 px-3 py-1 rounded-full hover:bg-amber-200 transition-colors"
              >
                <ExternalLink className="w-3 h-3" /> Open in new tab
              </a>
            </div>
            <button
              onClick={() => setTtsBlocked(false)}
              className="text-amber-400 hover:text-amber-600 text-lg leading-none"
            >
              ×
            </button>
          </div>
        )}
        {/* No Urdu voice hint */}
        {noUrduVoice && !ttsBlocked && (
          <div className="mb-4 bg-blue-50 border-2 border-blue-200 rounded-2xl p-3 flex items-start gap-3">
            <VolumeX className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              {cloudTts ? (
                <>
                  <p className="text-sm font-bold text-blue-700">Urdu audio plays from the internet</p>
                  <p className="text-xs text-blue-600">
                    No Urdu voice is installed on this device, so each phrase is spoken by our
                    online Urdu voice — the first tap takes a moment. For instant, offline Urdu
                    audio install the voice: Windows Settings → Time &amp; Language → Speech → Add
                    voices → &quot;Urdu (Pakistan)&quot;. Tip: Microsoft Edge has built-in Urdu
                    voices — no install needed.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold text-blue-700">Urdu voice not installed</p>
                  <p className="text-xs text-blue-600">
                    Audio reads Roman Urdu / English on this device. For full Urdu audio,
                    install a voice: Windows Settings → Time &amp; Language → Speech → Add
                    voices → &quot;Urdu (Pakistan)&quot;. Tip: Microsoft Edge has built-in Urdu
                    voices — no install needed.
                  </p>
                </>
              )}
            </div>
            <button
              onClick={() => setNoUrduVoice(false)}
              className="text-blue-300 hover:text-blue-500 text-lg leading-none"
            >
              ×
            </button>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
