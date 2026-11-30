"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getKidProfile, createProfile, updateStreak, saveProfile } from "@/lib/kids/progress";

export default function KidsEntryPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const existing = getKidProfile();
    if (existing) {
      // Update streak and redirect
      const updated = updateStreak(existing);
      saveProfile(updated);
      router.push("/kids/game");
    }
  }, [router]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Please enter your name! (اپنا نام لکھو!)");
      return;
    }
    // Warm up speech synthesis on this user gesture
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      // A space is silent but safe — an empty string fires error events in
      // some Chrome versions
      const warmup = new SpeechSynthesisUtterance(" ");
      warmup.volume = 0;
      window.speechSynthesis.speak(warmup);
    }
    createProfile(trimmed);
    router.push("/kids/game");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-100 via-orange-50 to-green-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Floating decorations */}
      <div className="absolute top-10 left-10 text-6xl opacity-30 animate-float">📚</div>
      <div className="absolute top-20 right-16 text-5xl opacity-30 animate-float" style={{ animationDelay: "1s" }}>⭐</div>
      <div className="absolute bottom-20 left-16 text-5xl opacity-30 animate-float" style={{ animationDelay: "2s" }}>🎨</div>
      <div className="absolute bottom-10 right-10 text-6xl opacity-30 animate-float" style={{ animationDelay: "0.5s" }}>🦊</div>
      <div className="absolute top-40 left-1/4 text-4xl opacity-20 animate-float" style={{ animationDelay: "1.5s" }}>🔢</div>
      <div className="absolute bottom-40 right-1/4 text-4xl opacity-20 animate-float" style={{ animationDelay: "2.5s" }}>🌈</div>

      {/* Back to main site */}
      <Link
        href="/"
        className="absolute top-4 left-4 flex items-center gap-2 text-gray-500 hover:text-gray-700 bg-white/60 backdrop-blur px-4 py-2 rounded-full text-sm font-semibold transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Ustaad AI Home
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Mascot */}
        <div className="text-center mb-6">
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="text-8xl mb-3"
          >
            🦊
          </motion.div>
          <h1 className="text-4xl font-extrabold text-gray-800 mb-1">
            Ustaad AI Kids
          </h1>
          <p className="text-lg text-orange-600 font-bold" dir="rtl">
            !استاد اے آئی بچے
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl p-8 border-2 border-yellow-200">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-extrabold text-gray-800 mb-1">
              !آؤ سیکھتے ہیں
            </h2>
            <p className="text-gray-500 text-sm">Let&apos;s learn together!</p>
          </div>

          <form onSubmit={handleStart} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2 text-center">
                What is your name? &nbsp; <span dir="rtl" className="text-orange-600">تمہارا نام کیا ہے؟</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); }}
                placeholder="Type your name here..."
                className="w-full px-6 py-4 border-3 border-yellow-300 rounded-2xl text-center text-xl font-bold text-gray-800 focus:border-orange-400 focus:outline-none focus:ring-4 focus:ring-orange-100 transition-all placeholder:text-gray-300"
                maxLength={30}
                autoFocus
              />
              {error && (
                <p className="text-red-500 text-sm text-center mt-2 font-semibold">{error}</p>
              )}
            </div>
            <button
              type="submit"
              className="w-full py-4 bg-gradient-to-r from-orange-400 via-yellow-400 to-green-400 text-white font-extrabold text-xl rounded-2xl shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              !شروع کریں &nbsp; Shuru Karein!
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-4 text-sm text-gray-400">
            <span>📐 Math</span>
            <span>•</span>
            <span>📖 Urdu</span>
            <span>•</span>
            <span>📕 Stories</span>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          No login required. Progress saved on this device.
        </p>
      </motion.div>
    </div>
  );
}
