"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle } from "lucide-react";
import StageShell from "../../components/StageShell";
import Chulbuli, { ChulbuliPose } from "../../components/Chulbuli";
import {
  GameProgress,
  getGameProgress,
  saveGameProgress,
  completeStage,
  addStars,
  isStageUnlocked,
} from "@/lib/kids/gameProgress";
import { NARRATION, fillLine, NarrationLine } from "@/lib/kids/narration";
import { speakUrdu, speakEnglish, stopSpeaking } from "@/lib/kids/chatbot";
import { URDU_LETTERS } from "@/lib/kids/content";
import { getMathProblems, MathProblem } from "@/lib/kids/content";

// ── ENGLISH ALPHABET DATA ──
const ENGLISH_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const LETTER_SOUNDS: Record<string, string> = {
  A: "ay", B: "buh", C: "kuh", D: "duh", E: "ee", F: "fuh",
  G: "guh", H: "huh", I: "eye", J: "juh", K: "kuh", L: "luh",
  M: "muh", N: "nuh", O: "oh", P: "puh", Q: "kwuh", R: "ruh",
  S: "suh", T: "tuh", U: "yoo", V: "vuh", W: "wuh", X: "ks",
  Y: "yuh", Z: "zuh",
};

export default function StageGameplayPage() {
  const router = useRouter();
  const params = useParams();
  const stageNum = Number(params.stage) as 1 | 2 | 3 | 4;

  const [progress, setProgress] = useState<GameProgress | null>(null);
  const [pose, setPose] = useState<ChulbuliPose>("idle");
  const [speech, setSpeech] = useState<NarrationLine | null>(null);
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [showComplete, setShowComplete] = useState(false);

  // Stage 2 state
  const [mathProblems] = useState<MathProblem[]>(() => getMathProblems("easy").slice(0, 15));
  const [currentMathIdx, setCurrentMathIdx] = useState(0);
  const [mathFeedback, setMathFeedback] = useState<"correct" | "wrong" | null>(null);

  // Stage 3 state
  const [activeUrduLetter, setActiveUrduLetter] = useState<string | null>(null);

  // Stage 4 state (word match) — uses URDU_WORDS
  const [currentWordIdx, setCurrentWordIdx] = useState(0);
  const [wordFeedback, setWordFeedback] = useState<"correct" | "wrong" | null>(null);

  useEffect(() => {
    const p = getGameProgress();
    setProgress(p);

    // Check if stage is unlocked
    if (!isStageUnlocked(p, stageNum)) {
      router.replace("/kids/game");
      return;
    }

    // Check if already completed
    if (p.stageCompletion[stageNum]) {
      // Allow replay — don't redirect
    }

    // Stage intro narration
    const introKey = `s${stageNum}.intro`;
    const introLine = NARRATION[introKey];
    if (introLine) {
      setPose("talking");
      setSpeech(introLine);
      // Stage 1 is English-focused — use English voice
      if (stageNum === 1) {
        speakEnglish(introLine.en);
      } else {
        speakUrdu(introLine.ur, introLine.en);
      }
      setTimeout(() => setPose("idle"), 4000);
    }

    return () => {
      stopSpeaking();
    };
  }, [stageNum, router]);

  const updateProgress = useCallback((updater: (p: GameProgress) => GameProgress) => {
    setProgress((prev) => {
      if (!prev) return prev;
      const updated = updater(prev);
      saveGameProgress(updated);
      return updated;
    });
  }, []);

  const handleExit = useCallback(() => {
    stopSpeaking();
    router.push("/kids/game");
  }, [router]);

  // ── NARRATION HELPERS ──
  const say = useCallback((line: NarrationLine, durationMs = 3500, englishOnly = false) => {
    setPose("talking");
    setSpeech(line);
    if (englishOnly) {
      speakEnglish(line.en);
    } else {
      speakUrdu(line.ur, line.en);
    }
    setTimeout(() => {
      setPose("happy");
      setTimeout(() => {
        setPose("idle");
        setSpeech(null);
      }, 1200);
    }, durationMs);
  }, []);

  const celebrate = useCallback((line: NarrationLine) => {
    setPose("celebrating");
    setSpeech(line);
    speakUrdu(line.ur, line.en);
    setShowComplete(true);
  }, []);

  // ── STAGE 1: ENGLISH LETTERS ──
  const completedLetters = progress?.completedLetters ?? [];

  const handleLetterTap = useCallback((letter: string) => {
    if (!progress) return;
    setActiveLetter(letter);

    // Stage 1 uses English voice for clear letter pronunciation
    const sound = LETTER_SOUNDS[letter] || letter.toLowerCase();
    const line = fillLine(NARRATION["s1.letter.intro"], { letter, sound });
    say(line, 3000, true);

    // After narration, also speak just the letter sound for reinforcement
    setTimeout(() => {
      speakEnglish(letter + ". " + sound);
    }, 2200);

    // Mark as completed after narration
    setTimeout(() => {
      if (!progress.completedLetters.includes(letter)) {
        updateProgress((p) => ({
          ...p,
          completedLetters: [...p.completedLetters, letter],
        }));

        const correctLine = fillLine(NARRATION["s1.letter.correct"], { letter });
        say(correctLine, 2500, true);
        updateProgress((p) => addStars(p, 1));
      }
    }, 3200);
  }, [progress, say, updateProgress]);

  // Check stage 1 completion
  useEffect(() => {
    if (stageNum !== 1 || !progress) return;
    if (progress.completedLetters.length >= 26 && !showComplete) {
      setTimeout(() => {
        celebrate(NARRATION["s1.all_done"]);
        // Override speech to English for stage 1 completion
        speakEnglish(NARRATION["s1.all_done"].en);
        updateProgress((p) => {
          const completed = completeStage(p, 1);
          return addStars(completed, 10);
        });
      }, 4000);
    }
  }, [stageNum, progress?.completedLetters.length, showComplete, celebrate, updateProgress]);

  // ── STAGE 2: MATH ──
  const currentMath = mathProblems[currentMathIdx];

  const handleMathAnswer = useCallback((answer: number) => {
    if (!progress || !currentMath) return;

    if (answer === currentMath.answer) {
      setMathFeedback("correct");
      // Math feedback is English-focused
      say(NARRATION["s2.correct"], 2000, true);

      setTimeout(() => {
        setMathFeedback(null);
        if (!progress.mathSolved.includes(currentMath.id)) {
          updateProgress((p) => ({
            ...p,
            mathSolved: [...p.mathSolved, currentMath.id],
          }));
          updateProgress((p) => addStars(p, 1));
        }

        if (currentMathIdx + 1 < mathProblems.length) {
          setCurrentMathIdx((i) => i + 1);
        } else {
          celebrate(NARRATION["s2.all_done"]);
          speakEnglish(NARRATION["s2.all_done"].en);
          updateProgress((p) => {
            const completed = completeStage(p, 2);
            return addStars(completed, 10);
          });
        }
      }, 2200);
    } else {
      setMathFeedback("wrong");
      say(NARRATION["s2.wrong"], 2000, true);
      setTimeout(() => setMathFeedback(null), 2200);
    }
  }, [progress, currentMath, currentMathIdx, mathProblems.length, say, celebrate, updateProgress]);

  // ── STAGE 3: URDU LETTERS ──
  const completedUrduLetters = progress?.completedUrduLetters ?? [];

  const handleUrduLetterTap = useCallback((letterId: string) => {
    if (!progress) return;
    const letter = URDU_LETTERS.find((l) => l.id === letterId);
    if (!letter) return;

    setActiveUrduLetter(letterId);

    const line = fillLine(NARRATION["s3.letter.intro"], {
      name: letter.name,
      nameUrdu: letter.nameUrdu,
    });
    say(line, 3000);

    setTimeout(() => {
      if (!progress.completedUrduLetters.includes(letterId)) {
        updateProgress((p) => ({
          ...p,
          completedUrduLetters: [...p.completedUrduLetters, letterId],
        }));

        const correctLine = fillLine(NARRATION["s3.letter.correct"], { name: letter.name });
        say(correctLine, 2500);
        updateProgress((p) => addStars(p, 1));
      }
    }, 3200);
  }, [progress, say, updateProgress]);

  // Check stage 3 completion
  useEffect(() => {
    if (stageNum !== 3 || !progress) return;
    if (progress.completedUrduLetters.length >= URDU_LETTERS.length && !showComplete) {
      setTimeout(() => {
        celebrate(NARRATION["s3.all_done"]);
        updateProgress((p) => {
          const completed = completeStage(p, 3);
          return addStars(completed, 10);
        });
      }, 4000);
    }
  }, [stageNum, progress?.completedUrduLetters.length, showComplete, celebrate, updateProgress]);

  // ── STAGE 4: WORD MATCH ──
  const wordList = useMemo(() => URDU_LETTERS.slice(0, 20).map((l) => ({
    id: l.id,
    english: l.exampleMeaning,
    urdu: l.exampleWord,
  })), []);

  const wordOptions = useMemo(() => {
    if (!wordList[currentWordIdx]) return [];
    const correct = wordList[currentWordIdx];
    const distractors = wordList
      .filter((_, i) => i !== currentWordIdx)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return [correct, ...distractors].sort(() => Math.random() - 0.5);
  }, [wordList, currentWordIdx]);

  const handleWordMatch = useCallback((selectedUrdu: string) => {
    if (!progress || !wordList[currentWordIdx]) return;
    const correct = wordList[currentWordIdx];

    if (selectedUrdu === correct.urdu) {
      setWordFeedback("correct");
      const line = fillLine(NARRATION["s4.word.correct"], { word: correct.english, meaning: correct.urdu });
      say(line, 3000);

      setTimeout(() => {
        setWordFeedback(null);
        if (!progress.wordsMatched.includes(correct.id)) {
          updateProgress((p) => ({
            ...p,
            wordsMatched: [...p.wordsMatched, correct.id],
          }));
          updateProgress((p) => addStars(p, 1));
        }

        if (currentWordIdx + 1 < wordList.length) {
          setCurrentWordIdx((i) => i + 1);
        } else {
          celebrate(NARRATION["s4.all_done"]);
          updateProgress((p) => {
            const completed = completeStage(p, 4);
            return addStars(completed, 10);
          });
        }
      }, 3200);
    } else {
      setWordFeedback("wrong");
      say(NARRATION["s4.word.wrong"], 2000);
      setTimeout(() => setWordFeedback(null), 2200);
    }
  }, [progress, wordList, currentWordIdx, say, celebrate, updateProgress]);

  // ── PROGRESS CALC ──
  const progressFraction = useMemo(() => {
    if (!progress) return 0;
    switch (stageNum) {
      case 1: return progress.completedLetters.length / 26;
      case 2: return currentMathIdx / mathProblems.length;
      case 3: return progress.completedUrduLetters.length / URDU_LETTERS.length;
      case 4: return currentWordIdx / wordList.length;
      default: return 0;
    }
  }, [progress, stageNum, currentMathIdx, mathProblems.length, wordList.length]);

  if (!progress) return null;

  // ── STAGE CONTENT ──
  let stageContent;

  switch (stageNum) {
    case 1:
      stageContent = (
        <div>
          <h3 className="text-center text-lg font-extrabold text-gray-700 mb-4">
            Tap a letter to hear it! &nbsp;
            <span dir="rtl" className="text-orange-500">حرف چھو کر سنو!</span>
          </h3>
          <div className="grid grid-cols-5 sm:grid-cols-7 gap-2 max-w-lg mx-auto">
            {ENGLISH_LETTERS.map((letter) => {
              const done = completedLetters.includes(letter);
              const active = activeLetter === letter;
              return (
                <motion.button
                  key={letter}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleLetterTap(letter)}
                  className={`relative w-full aspect-square rounded-xl text-2xl font-extrabold transition-all
                    ${done
                      ? "bg-green-100 text-green-700 border-2 border-green-300"
                      : active
                        ? "bg-yellow-200 text-yellow-800 border-2 border-yellow-400 scale-110 shadow-lg"
                        : "bg-white text-gray-700 border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50"
                    }`}
                >
                  {letter}
                  {done && (
                    <CheckCircle className="absolute top-0.5 right-0.5 w-4 h-4 text-green-500" />
                  )}
                </motion.button>
              );
            })}
          </div>
          <p className="text-center text-sm text-gray-500 mt-4 font-medium">
            {completedLetters.length} / 26 letters learned
          </p>
        </div>
      );
      break;

    case 2:
      stageContent = currentMath ? (
        <div className="max-w-md mx-auto">
          <h3 className="text-center text-lg font-extrabold text-gray-700 mb-6">
            Pick the right answer! &nbsp;
            <span dir="rtl" className="text-orange-500">صحیح جواب چنو!</span>
          </h3>
          <div className="bg-white rounded-2xl shadow-lg p-6 border-2 border-amber-200 text-center">
            <p className="text-5xl mb-2">{currentMath.visual}</p>
            <p className="text-3xl font-extrabold text-gray-800 mt-3">
              {currentMath.question}
            </p>
            <p className="text-lg text-orange-600 font-bold mt-1" dir="rtl">
              {currentMath.questionUrdu}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-5">
            {currentMath.options.map((opt) => (
              <motion.button
                key={opt}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleMathAnswer(opt)}
                className={`py-5 rounded-xl text-2xl font-extrabold shadow transition-all
                  ${mathFeedback === "correct"
                    ? "bg-green-400 text-white"
                    : mathFeedback === "wrong"
                      ? "bg-red-100 text-red-500"
                      : "bg-white text-gray-700 border-2 border-amber-200 hover:border-amber-400 hover:bg-amber-50"
                  }`}
              >
                {opt}
              </motion.button>
            ))}
          </div>
          <p className="text-center text-sm text-gray-500 mt-4 font-medium">
            Problem {currentMathIdx + 1} / {mathProblems.length}
          </p>
        </div>
      ) : null;
      break;

    case 3:
      stageContent = (
        <div>
          <h3 className="text-center text-lg font-extrabold text-gray-700 mb-4">
            Tap an Urdu letter! &nbsp;
            <span dir="rtl" className="text-orange-500">!اردو حرف چھوؤ</span>
          </h3>
          <div className="grid grid-cols-5 sm:grid-cols-7 gap-2 max-w-lg mx-auto">
            {URDU_LETTERS.map((letter) => {
              const done = completedUrduLetters.includes(letter.id);
              const active = activeUrduLetter === letter.id;
              return (
                <motion.button
                  key={letter.id}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleUrduLetterTap(letter.id)}
                  className={`relative w-full aspect-square rounded-xl text-2xl font-extrabold transition-all flex items-center justify-center
                    ${done
                      ? "bg-green-100 text-green-700 border-2 border-green-300"
                      : active
                        ? "bg-yellow-200 text-yellow-800 border-2 border-yellow-400 scale-110 shadow-lg"
                        : "bg-white text-gray-700 border-2 border-gray-200 hover:border-emerald-300 hover:bg-emerald-50"
                    }`}
                  dir="rtl"
                >
                  {letter.letter}
                  {done && (
                    <CheckCircle className="absolute top-0.5 right-0.5 w-3.5 h-3.5 text-green-500" />
                  )}
                </motion.button>
              );
            })}
          </div>
          <p className="text-center text-sm text-gray-500 mt-4 font-medium">
            {completedUrduLetters.length} / {URDU_LETTERS.length} letters learned
          </p>
        </div>
      );
      break;

    case 4:
      stageContent = wordList[currentWordIdx] ? (
        <div className="max-w-md mx-auto">
          <h3 className="text-center text-lg font-extrabold text-gray-700 mb-6">
            Match the word! &nbsp;
            <span dir="rtl" className="text-orange-500">!لفظ ملاؤ</span>
          </h3>
          <div className="bg-white rounded-2xl shadow-lg p-6 border-2 border-pink-200 text-center">
            <p className="text-sm text-gray-400 font-bold uppercase tracking-wide mb-1">English</p>
            <p className="text-4xl font-extrabold text-gray-800">
              {wordList[currentWordIdx].english}
            </p>
          </div>
          <p className="text-center text-sm text-gray-500 font-medium my-3" dir="rtl">
            :اردو مطلب چنو
          </p>
          <div className="grid grid-cols-2 gap-3">
            {wordOptions.map((opt) => (
              <motion.button
                key={opt.urdu}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleWordMatch(opt.urdu)}
                className={`py-5 rounded-xl text-2xl font-extrabold shadow transition-all
                  ${wordFeedback === "correct"
                    ? "bg-green-400 text-white"
                    : wordFeedback === "wrong"
                      ? "bg-red-100 text-red-500"
                      : "bg-white text-gray-700 border-2 border-pink-200 hover:border-pink-400 hover:bg-pink-50"
                  }`}
                dir="rtl"
              >
                {opt.urdu}
              </motion.button>
            ))}
          </div>
          <p className="text-center text-sm text-gray-500 mt-4 font-medium">
            Word {currentWordIdx + 1} / {wordList.length}
          </p>
        </div>
      ) : null;
      break;

    default:
      stageContent = (
        <div className="text-center py-12">
          <p className="text-xl font-bold text-gray-400">Coming Soon!</p>
        </div>
      );
  }

  return (
    <StageShell
      stage={stageNum}
      title={
        stageNum === 1 ? "English Letters" :
        stageNum === 2 ? "Math Fun" :
        stageNum === 3 ? "Urdu Letters" :
        "Word Match"
      }
      progress={progressFraction}
      stars={progress.stars}
      onExit={handleExit}
      chulbuliPose={pose}
      speechText={speech?.en}
      speechUrdu={speech?.ur}
    >
      {stageContent}

      {/* Stage completion overlay */}
      <AnimatePresence>
        {showComplete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.8, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.8, y: 30 }}
              className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center border-4 border-yellow-300"
            >
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-extrabold text-gray-800 mb-2">
                {NARRATION["stage_complete"].en}
              </h2>
              <p className="text-lg text-orange-600 font-bold mb-6" dir="rtl">
                {NARRATION["stage_complete"].ur}
              </p>
              <Chulbuli pose="celebrating" size={120} />
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => router.push("/kids/game")}
                  className="flex-1 py-3 bg-gradient-to-r from-orange-400 to-yellow-400 text-white font-bold rounded-xl shadow hover:shadow-lg transition-all"
                >
                  Back to Map
                </button>
                {stageNum < 4 && (
                  <button
                    onClick={() => {
                      setShowComplete(false);
                      router.push(`/kids/game/${stageNum + 1}`);
                    }}
                    className="flex-1 py-3 bg-gradient-to-r from-green-400 to-emerald-500 text-white font-bold rounded-xl shadow hover:shadow-lg transition-all"
                  >
                    Next Stage
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </StageShell>
  );
}
