"use client";

import { motion, AnimatePresence } from "framer-motion";

export type ChulbuliPose = "idle" | "talking" | "happy" | "celebrating";

interface ChulbuliProps {
  pose?: ChulbuliPose;
  /** English text shown in the speech bubble above the parrot */
  speech?: string;
  /** Urdu text shown below the English in the speech bubble */
  speechUrdu?: string;
  /** Image size in px (square) */
  size?: number;
  /** Whether the mascot floats/breathes when idle */
  animated?: boolean;
}

const POSE_IMAGES: Record<ChulbuliPose, string> = {
  idle:        "/chulbuli/idle.png",
  talking:     "/chulbuli/talking.png",
  happy:       "/chulbuli/happy.png",
  celebrating: "/chulbuli/celebrating.png",
};

const poseVariants = {
  initial: { opacity: 0, scale: 0.85, y: 12 },
  animate: { opacity: 1, scale: 1,   y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 22 } },
  exit:    { opacity: 0, scale: 0.85, y: -12, transition: { duration: 0.18 } },
};

const speechVariants = {
  initial: { opacity: 0, y: 10, scale: 0.9 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
  exit:    { opacity: 0, y: 8, scale: 0.9, transition: { duration: 0.15 } },
};

export default function Chulbuli({
  pose = "idle",
  speech,
  speechUrdu,
  size = 180,
  animated = true,
}: ChulbuliProps) {
  const showBubble = !!(speech || speechUrdu);

  return (
    <div className="flex flex-col items-center select-none">
      {/* Speech bubble */}
      <AnimatePresence mode="wait">
        {showBubble && (
          <motion.div
            key={`bubble-${speech}-${speechUrdu}`}
            variants={speechVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative max-w-xs mb-3 px-5 py-3 bg-white rounded-2xl shadow-lg border-2 border-yellow-300 text-center"
          >
            {speech && (
              <p className="text-sm font-bold text-gray-700 leading-snug">{speech}</p>
            )}
            {speechUrdu && (
              <p className="text-sm font-bold text-orange-600 mt-1 leading-snug" dir="rtl">
                {speechUrdu}
              </p>
            )}
            {/* Tail */}
            <div className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-4 h-4 bg-white border-b-2 border-r-2 border-yellow-300 rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mascot */}
      <motion.div
        animate={
          animated && pose === "idle"
            ? { y: [0, -6, 0] }
            : pose === "celebrating"
              ? { y: [0, -14, 0], rotate: [0, -3, 3, 0] }
              : {}
        }
        transition={
          animated
            ? { repeat: Infinity, duration: pose === "celebrating" ? 0.5 : 2.2, ease: "easeInOut" }
            : {}
        }
        className="relative"
        style={{ width: size, height: size }}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={pose}
            src={POSE_IMAGES[pose]}
            alt={`Chulbuli ${pose}`}
            width={size}
            height={size}
            variants={poseVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="object-contain drop-shadow-md"
            draggable={false}
          />
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
