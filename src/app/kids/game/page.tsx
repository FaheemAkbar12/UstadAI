"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Lock, Play, CheckCircle, Star, BookOpen, MessageCircle } from "lucide-react";
import Chulbuli from "../components/Chulbuli";
import {
  GameProgress,
  getGameProgress,
  saveGameProgress,
  isStageUnlocked,
} from "@/lib/kids/gameProgress";
import { NARRATION, fillLine } from "@/lib/kids/narration";

const STAGES: {
  num: 1 | 2 | 3 | 4;
  title: string;
  titleUrdu: string;
  emoji: string;
  color: string;
  ring: string;
}[] = [
  { num: 1, title: "English Letters", titleUrdu: "انگریزی حروف", emoji: "🔤", color: "from-sky-400 to-blue-500", ring: "ring-sky-300" },
  { num: 2, title: "Math Fun",        titleUrdu: "ریاضی",        emoji: "🔢", color: "from-amber-400 to-orange-500", ring: "ring-amber-300" },
  { num: 3, title: "Urdu Letters",    titleUrdu: "اردو حروف",    emoji: "📖", color: "from-emerald-400 to-green-500", ring: "ring-emerald-300" },
  { num: 4, title: "Word Match",      titleUrdu: "لفظ ملاؤ",     emoji: "🧩", color: "from-pink-400 to-rose-500", ring: "ring-pink-300" },
];

export default function GameMapPage() {
  const router = useRouter();
  const [progress, setProgress] = useState<GameProgress | null>(null);
  const [showNameInput, setShowNameInput] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [lockedToast, setLockedToast] = useState("");

  useEffect(() => {
    const p = getGameProgress();
    if (!p.name || p.name === "Friend") {
      // No meaningful name stored — ask for one
      setShowNameInput(true);
    } else {
      setProgress(p);
    }
  }, []);

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) return;
    // Warm up TTS
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      const warmup = new SpeechSynthesisUtterance(" ");
      warmup.volume = 0;
      window.speechSynthesis.speak(warmup);
    }
    const fresh = getGameProgress(trimmed);
    fresh.name = trimmed;
    saveGameProgress(fresh);
    setProgress(fresh);
    setShowNameInput(false);
  };

  const handleStageClick = (stageNum: 1 | 2 | 3 | 4) => {
    if (!progress) return;
    if (!isStageUnlocked(progress, stageNum)) {
      const line = fillLine(NARRATION["map.locked"], {});
      setLockedToast(line.en);
      setTimeout(() => setLockedToast(""), 2500);
      return;
    }
    router.push(`/kids/game/${stageNum}`);
  };

  const allComplete = progress
    ? Object.values(progress.stageCompletion).every(Boolean)
    : false;

  // ── NAME INPUT SCREEN ──
  if (showNameInput) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-100 via-orange-50 to-green-100 flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-10 left-10 text-6xl opacity-30 animate-pulse">🦜</div>
        <div className="absolute bottom-10 right-10 text-6xl opacity-30 animate-pulse" style={{ animationDelay: "0.5s" }}>🌈</div>

        <Link
          href="/"
          className="absolute top-4 left-4 flex items-center gap-2 text-gray-500 hover:text-gray-700 bg-white/60 backdrop-blur px-4 py-2 rounded-full text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Ustaad AI Home
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="text-center mb-6">
            <Chulbuli pose="happy" size={160} />
            <h1 className="text-3xl font-extrabold text-gray-800 mt-4">
              Meet Chulbuli!
            </h1>
            <p className="text-orange-600 font-bold" dir="rtl">
              !چلبلی سے ملو
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-8 border-2 border-yellow-200">
            <p className="text-center text-gray-600 mb-5 font-medium">
              What&apos;s your name, friend? &nbsp;
              <span dir="rtl" className="text-orange-600 font-bold">تمہارا نام کیا ہے؟</span>
            </p>
            <form onSubmit={handleNameSubmit} className="space-y-4">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Type your name..."
                className="w-full px-6 py-4 border-3 border-yellow-300 rounded-2xl text-center text-xl font-bold text-gray-800 focus:border-orange-400 focus:outline-none focus:ring-4 focus:ring-orange-100 transition-all placeholder:text-gray-300"
                maxLength={30}
                autoFocus
              />
              <button
                type="submit"
                className="w-full py-4 bg-gradient-to-r from-orange-400 via-yellow-400 to-green-400 text-white font-extrabold text-xl rounded-2xl shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                Start Adventure! &nbsp; !شروع کریں
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            No login required. Progress saved on this device.
          </p>
        </motion.div>
      </div>
    );
  }

  // ── GAME MAP SCREEN ──
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-20 left-8 text-7xl opacity-15 animate-pulse">☁️</div>
      <div className="absolute top-32 right-12 text-6xl opacity-15 animate-pulse" style={{ animationDelay: "1s" }}>⭐</div>
      <div className="absolute bottom-32 left-16 text-6xl opacity-15 animate-pulse" style={{ animationDelay: "2s" }}>🌺</div>

      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-white/60 backdrop-blur border-b border-white/40">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-gray-700 bg-white/70 px-3 py-1.5 rounded-full transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Home
        </Link>

        <div className="text-center">
          <h1 className="text-lg font-extrabold text-gray-800">
            Chulbuli&apos;s Learning Adventure
          </h1>
          <p className="text-xs text-gray-500" dir="rtl">!چلبلی کی سیکھنے کی مہم جوئی</p>
        </div>

        <div className="flex items-center gap-1 text-amber-500 font-bold text-sm">
          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          {progress?.stars ?? 0}
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Welcome back */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <p className="text-xl font-extrabold text-gray-800">
            {progress?.name ? (
              <>
                {NARRATION["map.welcome_back"].en.split("{name}")[0]}
                <span className="text-orange-500">{progress.name}</span>!
              </>
            ) : (
              NARRATION["map.welcome_back"].en
            )}
          </p>
          <p className="text-sm text-orange-600 font-bold mt-1" dir="rtl">
            {progress?.name
              ? fillLine(NARRATION["map.welcome_back"], { name: progress.name }).ur
              : "!خوش آمدید"}
          </p>
        </motion.div>

        {/* Stage nodes */}
        <div className="relative">
          {/* Connecting path */}
          <div className="absolute left-1/2 top-8 bottom-8 w-1 bg-white/50 -translate-x-1/2 rounded-full hidden sm:block" />

          <div className="grid grid-cols-2 sm:grid-cols-1 gap-4 sm:gap-6">
            {STAGES.map((s, i) => {
              const unlocked = progress ? isStageUnlocked(progress, s.num) : false;
              const completed = progress?.stageCompletion[s.num] ?? false;

              return (
                <motion.button
                  key={s.num}
                  initial={{ opacity: 0, x: i % 2 === 0 ? -30 : 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.12, type: "spring" as const, stiffness: 200, damping: 20 }}
                  onClick={() => handleStageClick(s.num)}
                  disabled={!unlocked && !completed}
                  className={`relative flex items-center gap-4 p-4 rounded-2xl border-2 transition-all
                    ${completed
                      ? "bg-white border-green-300 shadow-md"
                      : unlocked
                        ? "bg-white border-transparent shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] ring-4 " + s.ring
                        : "bg-gray-100/60 border-gray-200 opacity-60 cursor-not-allowed"
                    }`}
                >
                  {/* Stage icon */}
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-2xl shadow-md flex-shrink-0`}>
                    {completed ? (
                      <CheckCircle className="w-7 h-7 text-white" />
                    ) : unlocked ? (
                      <span>{s.emoji}</span>
                    ) : (
                      <Lock className="w-6 h-6 text-white/70" />
                    )}
                  </div>

                  {/* Stage info */}
                  <div className="text-left flex-1 min-w-0">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">
                      Stage {s.num}
                    </p>
                    <p className="text-base font-extrabold text-gray-800 leading-tight">
                      {s.title}
                    </p>
                    <p className="text-xs text-orange-500 font-bold" dir="rtl">
                      {s.titleUrdu}
                    </p>
                  </div>

                  {/* Play button */}
                  {(completed || unlocked) && (
                    <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${s.color} flex items-center justify-center shadow flex-shrink-0`}>
                      <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* All-complete celebration */}
        {allComplete && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-8 text-center"
          >
            <Chulbuli pose="celebrating" size={140} speech={NARRATION["map.celebrate"].en} speechUrdu={NARRATION["map.celebrate"].ur} />

            {/* Bonus links */}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/kids/stories"
                className="flex items-center gap-2 bg-purple-100 text-purple-700 font-bold px-4 py-2 rounded-full hover:bg-purple-200 transition-colors"
              >
                <BookOpen className="w-4 h-4" /> Stories
              </Link>
              <Link
                href="/kids/chat"
                className="flex items-center gap-2 bg-blue-100 text-blue-700 font-bold px-4 py-2 rounded-full hover:bg-blue-200 transition-colors"
              >
                <MessageCircle className="w-4 h-4" /> Talk to Chulbuli
              </Link>
            </div>
          </motion.div>
        )}

        {/* Locked toast */}
        {lockedToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm font-bold px-5 py-3 rounded-2xl shadow-lg z-50"
          >
            🔒 {lockedToast}
          </motion.div>
        )}

        {/* Reset button (tiny, bottom of page) */}
        <div className="text-center mt-10">
          <button
            onClick={() => {
              if (confirm("Reset all progress? This cannot be undone.")) {
                if (progress) {
                  const fresh = getGameProgress(progress.name);
                  fresh.name = progress.name;
                  fresh.stars = 0;
                  saveGameProgress(fresh);
                  setProgress({ ...fresh });
                }
              }
            }}
            className="text-xs text-gray-400 hover:text-red-400 underline transition-colors"
          >
            Reset Progress
          </button>
        </div>
      </div>
    </div>
  );
}
