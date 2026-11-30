"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import KidsLayout from "../components/KidsLayout";
import { URDU_LETTERS, URDU_WORDS, URDU_SENTENCES } from "@/lib/kids/content";
import { speakUrdu, stopSpeaking } from "@/lib/kids/chatbot";
import {
  getKidProfile, completeItem, addStars, checkBadges, saveProfile,
  KidProfile, Badge,
} from "@/lib/kids/progress";
import { Volume2, Check, BookOpen, Star, Trophy } from "lucide-react";

type Tab = "letters" | "words" | "sentences";

const CATEGORIES = ["جانور (Animals)", "پھل (Fruits)", "رنگ (Colors)", "جسم (Body)", "روزمرہ (Daily)"];

export default function ReadingPage() {
  const [tab, setTab] = useState<Tab>("letters");
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedSentence, setSelectedSentence] = useState<string | null>(null);
  const [activeWordCategory, setActiveWordCategory] = useState(CATEGORIES[0]);
  const [newBadges, setNewBadges] = useState<Badge[]>([]);
  const [profile, setProfile] = useState<KidProfile | null>(null);

  useEffect(() => {
    setProfile(getKidProfile());
    return () => stopSpeaking();
  }, []);

  const learnItem = (id: string, ttsText: string, ttsFallback?: string) => {
    speakUrdu(ttsText, ttsFallback);
    let p = getKidProfile();
    if (!p) return;
    const alreadyDone = p.completed.reading.includes(id);
    p = completeItem(p, "reading", id);
    if (!alreadyDone) {
      p = addStars(p, 1);
      const { profile: checked, newBadges: nb } = checkBadges(p);
      p = checked;
      if (nb.length > 0) setNewBadges((prev) => [...prev, ...nb]);
    }
    saveProfile(p);
    setProfile(p);
  };

  const isLearned = (id: string) => profile?.completed.reading.includes(id) || false;

  const tabs: { id: Tab; label: string; urdu: string }[] = [
    { id: "letters", label: "Letters", urdu: "حرف" },
    { id: "words", label: "Words", urdu: "لفظ" },
    { id: "sentences", label: "Sentences", urdu: "جملے" },
  ];

  const filteredWords = URDU_WORDS.filter((w) => w.category === activeWordCategory);

  return (
    <KidsLayout title="Padho Likhho (Read & Write)">
      {/* Badge notification */}
      {newBadges.length > 0 && (
        <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="mb-4 bg-yellow-50 border-2 border-yellow-300 rounded-2xl p-3 text-center">
          <p className="text-sm font-bold text-yellow-700 flex items-center justify-center gap-1">
            <Trophy className="w-4 h-4" /> New Badge! {newBadges.map((b) => b.emoji).join(" ")}
          </p>
        </motion.div>
      )}

      {/* Title */}
      <div className="text-center mb-6">
        <h1 className="text-2xl font-extrabold text-gray-800">پڑھو لکھو</h1>
        <p className="text-gray-500 text-sm">Learn Urdu letters, words & sentences!</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white rounded-2xl p-1 shadow-sm border border-gray-200 mb-6">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
              tab === t.id
                ? "bg-gradient-to-r from-orange-400 to-amber-500 text-white shadow-md"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            {t.label} <span className="opacity-70" dir="rtl">({t.urdu})</span>
          </button>
        ))}
      </div>

      {/* LETTERS TAB */}
      {tab === "letters" && (
        <div>
          <p className="text-sm text-gray-500 text-center mb-4">
            Tap any letter to hear its pronunciation! 🔊
            <br />
            <span className="text-xs">سیکھے ہوئے: {profile?.completed.reading.filter((id) => id.startsWith("letter_")).length || 0}/{URDU_LETTERS.length}</span>
          </p>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {URDU_LETTERS.map((letter) => {
              const learned = isLearned(letter.id);
              const isSelected = selectedLetter === letter.id;
              return (
                <motion.button
                  key={letter.id}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => {
                    setSelectedLetter(isSelected ? null : letter.id);
                    learnItem(letter.id, letter.letter + " " + letter.nameUrdu, letter.name);
                  }}
                  className={`relative p-3 rounded-2xl text-center transition-all cursor-pointer border-2 ${
                    isSelected
                      ? "border-orange-400 bg-orange-50 shadow-md scale-105"
                      : learned
                      ? "border-green-300 bg-green-50"
                      : "border-gray-200 bg-white hover:border-orange-300 hover:bg-orange-50"
                  }`}
                >
                  <span className="text-3xl font-bold block" dir="rtl">{letter.letter}</span>
                  <span className="text-[10px] text-gray-500 font-semibold">{letter.name}</span>
                  {learned && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Selected letter detail */}
          {selectedLetter && (() => {
            const l = URDU_LETTERS.find((x) => x.id === selectedLetter);
            if (!l) return null;
            return (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 card p-4 border-2 border-orange-200 bg-orange-50">
                <div className="flex items-center gap-4">
                  <span className="text-6xl font-bold" dir="rtl">{l.letter}</span>
                  <div>
                    <h3 className="font-extrabold text-gray-800 text-lg">{l.name} ({l.nameUrdu})</h3>
                    <p className="text-gray-600 text-sm">Pronunciation: <span className="font-bold">{l.pronunciation}</span></p>
                    <p className="text-gray-600 text-sm">Example: <span className="font-bold" dir="rtl">{l.exampleWord}</span> = {l.exampleMeaning}</p>
                    <button onClick={() => speakUrdu(l.exampleWord, l.exampleMeaning)} className="mt-2 flex items-center gap-1 text-orange-600 text-sm font-bold hover:text-orange-800">
                      <Volume2 className="w-4 h-4" /> Hear example word
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })()}
        </div>
      )}

      {/* WORDS TAB */}
      {tab === "words" && (
        <div>
          <p className="text-sm text-gray-500 text-center mb-3">
            Tap any word to hear it! 🔊
            <br />
            <span className="text-xs">سیکھے ہوئے: {profile?.completed.reading.filter((id) => id.startsWith("word_")).length || 0}/{URDU_WORDS.length}</span>
          </p>

          {/* Category pills */}
          <div className="flex flex-wrap gap-2 justify-center mb-4">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveWordCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeWordCategory === cat
                    ? "bg-orange-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
                dir="rtl"
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {filteredWords.map((word) => {
              const learned = isLearned(word.id);
              const isSelected = selectedWord === word.id;
              return (
                <motion.button
                  key={word.id}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setSelectedWord(isSelected ? null : word.id);
                    learnItem(word.id, word.word, word.transliteration);
                  }}
                  className={`flex items-center gap-3 p-3 rounded-2xl text-left transition-all cursor-pointer border-2 ${
                    isSelected
                      ? "border-orange-400 bg-orange-50 shadow-md"
                      : learned
                      ? "border-green-200 bg-green-50"
                      : "border-gray-200 bg-white hover:border-orange-300"
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
                    <Volume2 className="w-5 h-5 text-orange-500" />
                  </div>
                  <div className="flex-1">
                    <span className="text-xl font-bold text-gray-800 block" dir="rtl">{word.word}</span>
                    <span className="text-xs text-gray-500">{word.transliteration} = {word.meaning}</span>
                  </div>
                  {learned && <Check className="w-5 h-5 text-green-500 shrink-0" />}
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* SENTENCES TAB */}
      {tab === "sentences" && (
        <div className="space-y-3">
          <p className="text-sm text-gray-500 text-center mb-3">
            Tap a sentence to hear it spoken! 🔊
          </p>
          {URDU_SENTENCES.map((sent) => {
            const isSelected = selectedSentence === sent.id;
            return (
              <motion.div
                key={sent.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`card p-4 cursor-pointer transition-all border-2 ${
                  isSelected ? "border-orange-400 bg-orange-50" : "border-gray-200 hover:border-orange-300"
                }`}
                onClick={() => {
                  setSelectedSentence(isSelected ? null : sent.id);
                  learnItem("sent_" + sent.id, sent.sentence, sent.transliteration);
                }}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="text-xl font-bold text-gray-800" dir="rtl">{sent.sentence}</p>
                    <p className="text-sm text-gray-500 italic">{sent.transliteration}</p>
                    <p className="text-sm text-gray-600">{sent.meaning}</p>
                  </div>
                  <button className="p-2 text-orange-500 hover:bg-orange-100 rounded-xl shrink-0">
                    <Volume2 className="w-5 h-5" />
                  </button>
                </div>

                {/* Word breakdown */}
                {isSelected && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 pt-3 border-t border-orange-200">
                    <p className="text-xs font-bold text-orange-600 mb-2">Word-by-word breakdown:</p>
                    <div className="flex flex-wrap gap-2">
                      {sent.words.map((w, i) => (
                        <button
                          key={i}
                          onClick={(e) => { e.stopPropagation(); speakUrdu(w.urdu, w.english || undefined); }}
                          className="bg-white border border-orange-200 rounded-xl px-3 py-2 text-center hover:bg-orange-50 transition-colors"
                        >
                          <span className="text-lg font-bold block" dir="rtl">{w.urdu}</span>
                          <span className="text-[10px] text-gray-500">{w.english}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </KidsLayout>
  );
}
