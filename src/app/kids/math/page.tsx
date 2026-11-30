"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import KidsLayout from "../components/KidsLayout";
import { getMathProblems, MathProblem } from "@/lib/kids/content";
import {
  getKidProfile, addStars, completeItem, checkBadges, saveProfile,
  KidProfile, Badge,
} from "@/lib/kids/progress";
import { Star, Check, X, RotateCcw, Trophy } from "lucide-react";

type Difficulty = "easy" | "medium" | "hard";

const DIFF_LABELS: { id: Difficulty; label: string; urdu: string; color: string }[] = [
  { id: "easy", label: "Easy", urdu: "آسان", color: "from-green-400 to-emerald-500" },
  { id: "medium", label: "Medium", urdu: "درمیانہ", color: "from-blue-400 to-indigo-500" },
  { id: "hard", label: "Hard", urdu: "مشکل", color: "from-purple-400 to-pink-500" },
];

export default function MathPage() {
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [problems, setProblems] = useState<MathProblem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [finished, setFinished] = useState(false);
  const [newBadges, setNewBadges] = useState<Badge[]>([]);
  const [profile, setProfile] = useState<KidProfile | null>(null);

  const ROUND_SIZE = 10;

  useEffect(() => {
    setProfile(getKidProfile());
  }, []);

  const startRound = (diff: Difficulty) => {
    setDifficulty(diff);
    setProblems(getMathProblems(diff).slice(0, ROUND_SIZE));
    setCurrentIdx(0);
    setScore(0);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setFinished(false);
    setNewBadges([]);
  };

  const handleAnswer = (answer: number) => {
    if (selectedAnswer !== null) return; // already answered
    setSelectedAnswer(answer);
    const correct = answer === problems[currentIdx].answer;
    setIsCorrect(correct);

    if (correct) {
      setScore((s) => s + 1);
      // Update profile
      let p = getKidProfile();
      if (p) {
        p = addStars(p, 2);
        p = completeItem(p, "math", problems[currentIdx].id);
        const { profile: checked, newBadges: nb } = checkBadges(p);
        p = checked;
        if (nb.length > 0) setNewBadges((prev) => [...prev, ...nb]);
        saveProfile(p);
        setProfile(p);
      }
    }
  };

  const nextProblem = () => {
    if (currentIdx + 1 >= problems.length) {
      setFinished(true);
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedAnswer(null);
      setIsCorrect(null);
    }
  };

  const currentProblem = problems[currentIdx];

  // Difficulty selection screen
  if (!difficulty) {
    return (
      <KidsLayout title="Hisaab Khel (Math)">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <span className="text-6xl mb-3 block">🧮</span>
          <h1 className="text-3xl font-extrabold text-gray-800 mb-1">حساب کھیل</h1>
          <p className="text-gray-500">Choose a difficulty to start!</p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
          {DIFF_LABELS.map((d) => (
            <motion.button
              key={d.id}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => startRound(d.id)}
              className={`card p-6 text-center cursor-pointer border-2 border-transparent hover:border-gray-200 transition-all`}
            >
              <div className={`w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br ${d.color} flex items-center justify-center`}>
                <span className="text-3xl text-white font-extrabold">
                  {d.id === "easy" ? "1+1" : d.id === "medium" ? "5-3" : "4×3"}
                </span>
              </div>
              <h3 className="font-extrabold text-gray-800 text-lg">{d.label}</h3>
              <p className="text-orange-600 font-bold text-sm" dir="rtl">{d.urdu}</p>
              <p className="text-gray-400 text-xs mt-1">
                {d.id === "easy" ? "Counting & simple add" : d.id === "medium" ? "Addition & subtraction" : "Multiplication"}
              </p>
            </motion.button>
          ))}
        </div>
      </KidsLayout>
    );
  }

  // Finished screen
  if (finished) {
    const starsEarned = score * 2;
    return (
      <KidsLayout title="Hisaab Khel (Math)">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-8">
          <span className="text-7xl block mb-4">🎉</span>
          <h1 className="text-3xl font-extrabold text-gray-800 mb-2">!شاباش</h1>
          <p className="text-gray-500 mb-6">Great job! Here are your results:</p>

          <div className="card p-6 max-w-sm mx-auto mb-6 border-2 border-yellow-200">
            <p className="text-5xl font-extrabold text-gray-800 mb-2">{score}/{ROUND_SIZE}</p>
            <div className="flex items-center justify-center gap-1 mb-3">
              {[...Array(ROUND_SIZE)].map((_, i) => (
                <Star key={i} className={`w-5 h-5 ${i < score ? "text-yellow-500 fill-yellow-500" : "text-gray-300"}`} />
              ))}
            </div>
            <p className="text-yellow-600 font-bold flex items-center justify-center gap-1">
              <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" /> +{starsEarned} stars earned!
            </p>
          </div>

          {newBadges.length > 0 && (
            <div className="card p-4 max-w-sm mx-auto mb-6 border-2 border-orange-200 bg-orange-50">
              <p className="text-sm font-bold text-orange-600 mb-2 flex items-center justify-center gap-1">
                <Trophy className="w-4 h-4" /> New Badge!
              </p>
              {newBadges.map((b) => (
                <div key={b.id} className="inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-full mx-1">
                  <span className="text-xl">{b.emoji}</span>
                  <span className="text-sm font-bold text-gray-700">{b.name}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => startRound(difficulty)}
              className="px-6 py-3 bg-gradient-to-r from-blue-400 to-indigo-500 text-white font-bold rounded-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
            >
              <RotateCcw className="w-5 h-5" /> Play Again
            </button>
            <button
              onClick={() => setDifficulty(null)}
              className="px-6 py-3 bg-gray-100 text-gray-600 font-bold rounded-2xl hover:bg-gray-200 transition-all"
            >
              Change Level
            </button>
          </div>
        </motion.div>
      </KidsLayout>
    );
  }

  // Active problem
  return (
    <KidsLayout title="Hisaab Khel (Math)">
      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-1 text-xs text-gray-500">
          <span>Question {currentIdx + 1} of {problems.length}</span>
          <span className="font-bold text-yellow-600 flex items-center gap-1">
            <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" /> {score} correct
          </span>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-400 to-indigo-500 rounded-full transition-all duration-300"
            style={{ width: `${((currentIdx + 1) / problems.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Problem card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentProblem.id}
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          className="card p-6 mb-6 border-2 border-blue-100"
        >
          <p className="text-gray-400 text-sm mb-2" dir="rtl">{currentProblem.questionUrdu}</p>
          <h2 className="text-4xl font-extrabold text-gray-800 text-center mb-3">{currentProblem.question}</h2>
          <p className="text-center text-3xl mb-4">{currentProblem.visual}</p>

          {/* Options */}
          <div className="grid grid-cols-2 gap-3">
            {currentProblem.options.map((opt, i) => {
              let btnClass = "card p-4 text-center cursor-pointer border-2 transition-all hover:scale-105 active:scale-95 ";
              if (selectedAnswer === null) {
                btnClass += "border-gray-200 hover:border-blue-300 hover:bg-blue-50";
              } else if (opt === currentProblem.answer) {
                btnClass += "border-green-400 bg-green-50 ring-2 ring-green-300";
              } else if (opt === selectedAnswer && !isCorrect) {
                btnClass += "border-red-400 bg-red-50 ring-2 ring-red-300";
              } else {
                btnClass += "border-gray-100 opacity-50";
              }
              return (
                <motion.button
                  key={i}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleAnswer(opt)}
                  disabled={selectedAnswer !== null}
                  className={btnClass}
                >
                  <span className="text-3xl font-extrabold text-gray-800">{opt}</span>
                  {selectedAnswer !== null && opt === currentProblem.answer && (
                    <Check className="w-5 h-5 text-green-500 mx-auto mt-1" />
                  )}
                  {selectedAnswer === opt && !isCorrect && (
                    <X className="w-5 h-5 text-red-500 mx-auto mt-1" />
                  )}
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Feedback + next */}
      {selectedAnswer !== null && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          {isCorrect ? (
            <div className="text-center mb-4 bg-green-50 border-2 border-green-200 rounded-2xl p-3">
              <p className="text-green-700 font-extrabold text-lg">!شاباش — Shabash! 🌟</p>
              <p className="text-green-600 text-sm">+2 stars!</p>
            </div>
          ) : (
            <div className="text-center mb-4 bg-orange-50 border-2 border-orange-200 rounded-2xl p-3">
              <p className="text-orange-700 font-bold">Koi baat nahi! The answer is <span className="font-extrabold">{currentProblem.answer}</span></p>
              <p className="text-orange-600 text-sm" dir="rtl">کوئی بات نہیں! جواب ہے {currentProblem.answer}</p>
            </div>
          )}
          <button
            onClick={nextProblem}
            className="w-full py-3 bg-gradient-to-r from-blue-400 to-indigo-500 text-white font-bold rounded-2xl hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            {currentIdx + 1 >= problems.length ? "See Results!" : "Next Question →"}
          </button>
        </motion.div>
      )}
    </KidsLayout>
  );
}
