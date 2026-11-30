"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import KidsLayout from "../components/KidsLayout";
import { STORIES, Story, StoryParagraph } from "@/lib/kids/content";
import { speakUrdu, stopSpeaking } from "@/lib/kids/chatbot";
import {
  getKidProfile, completeItem, addStars, checkBadges, saveProfile,
  KidProfile, Badge,
} from "@/lib/kids/progress";
import { Volume2, VolumeX, Play, Pause, Star, Trophy, ChevronRight, RotateCcw } from "lucide-react";

export default function StoriesPage() {
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [paragraphIdx, setParagraphIdx] = useState(0);
  const [isAutoRead, setIsAutoRead] = useState(false);
  const [showVocab, setShowVocab] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [newBadges, setNewBadges] = useState<Badge[]>([]);
  const [profile, setProfile] = useState<KidProfile | null>(null);

  useEffect(() => {
    setProfile(getKidProfile());
    return () => stopSpeaking();
  }, []);

  const currentParagraph: StoryParagraph | null = selectedStory ? selectedStory.paragraphs[paragraphIdx] : null;

  const startAutoRead = (textUrdu: string, fallbackText: string) => {
    setIsAutoRead(true);
    speakUrdu(textUrdu, fallbackText);
    // Auto-stop after a reasonable duration
    const words = textUrdu.split(/\s+/).length;
    const duration = Math.max(5000, words * 600);
    setTimeout(() => setIsAutoRead(false), duration);
  };

  const stopAutoRead = () => {
    stopSpeaking();
    setIsAutoRead(false);
  };

  const selectChoice = (nextParagraph: number) => {
    stopAutoRead();
    setParagraphIdx(nextParagraph);
  };

  const completeStory = () => {
    if (!selectedStory) return;
    let p = getKidProfile();
    if (!p) return;
    const storyId = `story_${selectedStory.id}`;
    const alreadyDone = p.completed.stories.includes(storyId);
    p = completeItem(p, "stories", storyId);
    if (!alreadyDone) {
      p = addStars(p, 5);
      const { profile: checked, newBadges: nb } = checkBadges(p);
      p = checked;
      if (nb.length > 0) setNewBadges((prev) => [...prev, ...nb]);
    }
    saveProfile(p);
    setProfile(p);
    setCompleted(true);
  };

  const restartStory = () => {
    stopAutoRead();
    setParagraphIdx(0);
    setCompleted(false);
    setShowVocab(null);
  };

  const backToSelection = () => {
    stopAutoRead();
    setSelectedStory(null);
    setParagraphIdx(0);
    setCompleted(false);
    setShowVocab(null);
  };

  const isStoryCompleted = (storyId: string) =>
    profile?.completed.stories.includes(`story_${storyId}`) || false;

  // Story selection screen
  if (!selectedStory) {
    return (
      <KidsLayout title="Kahaniyan (Stories)">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-gray-800">کہانیاں</h1>
          <p className="text-gray-500 text-sm">Choose a story to read! Tap to listen!</p>
        </div>

        {/* Badge notification */}
        {newBadges.length > 0 && (
          <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="mb-4 bg-yellow-50 border-2 border-yellow-300 rounded-2xl p-3 text-center">
            <p className="text-sm font-bold text-yellow-700 flex items-center justify-center gap-1">
              <Trophy className="w-4 h-4" /> New Badge! {newBadges.map((b) => b.emoji).join(" ")}
            </p>
          </motion.div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {STORIES.map((story) => {
            const done = isStoryCompleted(story.id);
            return (
              <motion.button
                key={story.id}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => { setSelectedStory(story); restartStory(); }}
                className={`card p-5 text-left cursor-pointer border-2 transition-all ${
                  done
                    ? "border-green-300 bg-green-50"
                    : "border-purple-100 hover:border-purple-300 hover:shadow-md"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-4xl shrink-0">{story.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold text-gray-800 text-lg">{story.title}</h3>
                    <p className="text-purple-600 font-bold text-sm" dir="rtl">{story.titleUrdu}</p>
                    <p className="text-gray-500 text-xs mt-1 italic">&quot;{story.moral}&quot;</p>
                    {done && (
                      <div className="flex items-center gap-1 mt-2 text-green-600 text-xs font-bold">
                        <Star className="w-3 h-3 fill-green-500" /> Completed! +5 stars
                      </div>
                    )}
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 shrink-0 mt-2" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </KidsLayout>
    );
  }

  // Story completed screen
  if (completed) {
    return (
      <KidsLayout title={selectedStory.title}>
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-10">
          <span className="text-7xl block mb-4">📖</span>
          <h1 className="text-2xl font-extrabold text-gray-800 mb-1">!کہانی ختم</h1>
          <p className="text-gray-500 mb-4">Story Complete!</p>

          <div className="card p-5 max-w-md mx-auto mb-6 border-2 border-purple-200 bg-purple-50">
            <p className="text-lg font-bold text-gray-800 mb-1" dir="rtl">{selectedStory.moralUrdu}</p>
            <p className="text-sm text-gray-600 italic">&quot;{selectedStory.moral}&quot;</p>
            <div className="flex items-center justify-center gap-1 mt-3 text-yellow-600 font-bold">
              <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" /> +5 stars earned!
            </div>
          </div>

          {newBadges.length > 0 && (
            <div className="card p-3 max-w-md mx-auto mb-6 border-2 border-yellow-300 bg-yellow-50">
              <p className="text-sm font-bold text-yellow-700">
                <Trophy className="w-4 h-4 inline" /> New Badge! {newBadges.map((b) => `${b.emoji} ${b.name}`).join(", ")}
              </p>
            </div>
          )}

          <div className="flex items-center justify-center gap-3">
            <button
              onClick={restartStory}
              className="px-5 py-3 bg-purple-500 text-white font-bold rounded-2xl hover:bg-purple-600 flex items-center gap-2 transition-all"
            >
              <RotateCcw className="w-5 h-5" /> Read Again
            </button>
            <button
              onClick={backToSelection}
              className="px-5 py-3 bg-gray-100 text-gray-700 font-bold rounded-2xl hover:bg-gray-200 transition-all"
            >
              More Stories
            </button>
          </div>
        </motion.div>
      </KidsLayout>
    );
  }

  // Active reading
  if (!currentParagraph) return null;

  return (
    <KidsLayout title={selectedStory.title}>
      {/* Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1 text-xs text-gray-500">
          <span>{selectedStory.titleUrdu} — {selectedStory.title}</span>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-purple-400 to-pink-500 rounded-full transition-all duration-500"
            style={{ width: `${((paragraphIdx + 1) / selectedStory.paragraphs.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Paragraph card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={paragraphIdx}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          className="card p-6 mb-4 border-2 border-purple-100"
        >
          {/* Urdu text */}
          <p className="text-xl leading-relaxed text-gray-800 mb-4 font-semibold" dir="rtl">
            {currentParagraph.textUrdu}
          </p>

          {/* English translation (collapsible) */}
          <p className="text-sm text-gray-500 italic mb-4">{currentParagraph.text}</p>

          {/* Audio controls */}
          <div className="flex items-center gap-2 mb-4">
            {isAutoRead ? (
              <button
                onClick={stopAutoRead}
                className="flex items-center gap-1.5 px-4 py-2 bg-red-100 text-red-600 rounded-full text-sm font-bold hover:bg-red-200 transition-colors"
              >
                <Pause className="w-4 h-4" /> Stop
              </button>
            ) : (
              <button
                onClick={() => startAutoRead(currentParagraph.textUrdu, currentParagraph.text)}
                className="flex items-center gap-1.5 px-4 py-2 bg-purple-100 text-purple-600 rounded-full text-sm font-bold hover:bg-purple-200 transition-colors"
              >
                <Play className="w-4 h-4" /> Suno! (Listen)
              </button>
            )}
            {currentParagraph.vocabulary && currentParagraph.vocabulary.length > 0 && (
              <button
                onClick={() => setShowVocab(showVocab === `p${paragraphIdx}` ? null : `p${paragraphIdx}`)}
                className="flex items-center gap-1.5 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-full text-sm font-bold hover:bg-yellow-200 transition-colors"
              >
                📚 Words
              </button>
            )}
          </div>

          {/* Vocabulary highlights */}
          {showVocab === `p${paragraphIdx}` && currentParagraph.vocabulary && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mb-4">
              <div className="flex flex-wrap gap-2">
                {currentParagraph.vocabulary.map((v, i) => (
                  <button
                    key={i}
                    onClick={() => speakUrdu(v.word, v.transliteration)}
                    className="bg-yellow-50 border border-yellow-200 rounded-xl px-3 py-2 text-center hover:bg-yellow-100 transition-colors"
                  >
                    <span className="text-lg font-bold block" dir="rtl">{v.word}</span>
                    <span className="text-[10px] text-gray-500">{v.transliteration} · {v.meaning}</span>
                    <Volume2 className="w-3 h-3 text-yellow-600 mx-auto mt-1" />
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Choices or ending */}
      {currentParagraph.isEnding ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="card p-4 mb-4 border-2 border-green-200 bg-green-50 text-center">
            <p className="text-green-700 font-bold">The End! — !کہانی ختم</p>
          </div>
          <button
            onClick={completeStory}
            className="w-full py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-2xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <Star className="w-5 h-5" /> Complete Story (+5 Stars!)
          </button>
        </motion.div>
      ) : currentParagraph.choices ? (
        <div className="space-y-2">
          <p className="text-sm text-gray-500 font-bold text-center mb-2">What happens next? — ?پھر کیا ہوا</p>
          {currentParagraph.choices.map((choice, i) => (
            <motion.button
              key={i}
              whileTap={{ scale: 0.97 }}
              onClick={() => selectChoice(choice.nextParagraph)}
              className="w-full card p-4 text-left cursor-pointer border-2 border-purple-100 hover:border-purple-400 hover:bg-purple-50 transition-all flex items-center gap-3"
            >
              <span className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-extrabold text-sm shrink-0">
                {String.fromCharCode(65 + i)}
              </span>
              <div>
                <p className="font-bold text-gray-800 text-sm" dir="rtl">{choice.textUrdu}</p>
                <p className="text-xs text-gray-500">{choice.text}</p>
              </div>
            </motion.button>
          ))}
        </div>
      ) : null}
    </KidsLayout>
  );
}
