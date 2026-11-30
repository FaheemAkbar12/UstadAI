"use client";

import { ReactNode, useCallback, useState } from "react";
import { motion } from "framer-motion";
import { Star, LogOut } from "lucide-react";
import Chulbuli, { ChulbuliPose } from "./Chulbuli";

interface StageShellProps {
  /** Stage number 1-4 */
  stage: 1 | 2 | 3 | 4;
  /** Localized stage title */
  title: string;
  /** English subtitle shown under the title */
  subtitle?: string;
  /** Fraction of stage completed (0..1) */
  progress: number;
  /** Total stars earned so far (displayed top-right) */
  stars: number;
  /** Called when the Exit button is clicked */
  onExit: () => void;
  /** Main gameplay content */
  children: ReactNode;
  /** Current Chulbuli pose (controlled by parent) */
  chulbuliPose?: ChulbuliPose;
  /** Current speech bubble English text */
  speechText?: string;
  /** Current speech bubble Urdu text */
  speechUrdu?: string;
}

const STAGE_COLORS: Record<number, string> = {
  1: "from-sky-100 via-blue-50 to-indigo-100",
  2: "from-amber-100 via-orange-50 to-yellow-100",
  3: "from-emerald-100 via-green-50 to-teal-100",
  4: "from-pink-100 via-rose-50 to-purple-100",
};

const STAGE_TITLES: Record<number, string> = {
  1: "English Letters",
  2: "Math Fun",
  3: "Urdu Letters",
  4: "Word Match",
};

export default function StageShell({
  stage,
  title,
  subtitle,
  progress,
  stars,
  onExit,
  children,
  chulbuliPose = "idle",
  speechText,
  speechUrdu,
}: StageShellProps) {
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const confirmExit = useCallback(() => {
    if (showExitConfirm) {
      onExit();
    } else {
      setShowExitConfirm(true);
      setTimeout(() => setShowExitConfirm(false), 3000);
    }
  }, [showExitConfirm, onExit]);

  return (
    <div className={`min-h-screen bg-gradient-to-br ${STAGE_COLORS[stage]} flex flex-col`}>
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-3 bg-white/60 backdrop-blur border-b border-white/40">
        <button
          onClick={confirmExit}
          className="flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-red-500 bg-white/70 px-3 py-1.5 rounded-full transition-colors"
        >
          <LogOut className="w-4 h-4" />
          {showExitConfirm ? "Confirm exit?" : "Exit"}
        </button>

        <div className="text-center">
          <h2 className="text-base font-extrabold text-gray-800 leading-tight">
            Stage {stage}: {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-gray-500">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-1 text-amber-500 font-bold text-sm">
          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
          {stars}
        </div>
      </header>

      {/* Progress bar */}
      <div className="h-1.5 bg-white/40">
        <motion.div
          className="h-full bg-gradient-to-r from-green-400 to-emerald-500"
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, progress * 100)}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>

      {/* Main content area */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Gameplay area */}
        <div className="flex-1 p-4 overflow-y-auto">
          {children}
        </div>

        {/* Chulbuli sidebar (desktop) */}
        <div className="hidden md:flex flex-col items-center justify-end p-4 w-64">
          <Chulbuli
            pose={chulbuliPose}
            speech={speechText}
            speechUrdu={speechUrdu}
            size={200}
          />
        </div>
      </main>

      {/* Chulbuli mobile footer */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur border-t border-white/50 px-4 py-2 flex items-center gap-3 z-30">
        <Chulbuli pose={chulbuliPose} size={56} animated={false} />
        <div className="flex-1 min-w-0">
          {speechText && (
            <p className="text-xs font-bold text-gray-700 truncate">{speechText}</p>
          )}
          {speechUrdu && (
            <p className="text-xs font-bold text-orange-600 truncate" dir="rtl">{speechUrdu}</p>
          )}
        </div>
      </div>
    </div>
  );
}
