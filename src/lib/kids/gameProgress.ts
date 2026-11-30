// ── Game Progress Persistence ── localStorage-based stage progression
// Separate from the legacy KidProfile so the existing dashboard/badges stay intact.

const GAME_KEY = "ustaad_ai_kids_game";

export interface GameProgress {
  name: string;
  currentStage: 1 | 2 | 3 | 4;
  stageCompletion: {
    1: boolean;
    2: boolean;
    3: boolean;
    4: boolean;
  };
  completedLetters: string[];   // Stage 1: English letters (e.g. ["A", "B"])
  mathSolved: string[];         // Stage 2: MathProblem IDs
  completedUrduLetters: string[]; // Stage 3: Urdu letter IDs
  wordsMatched: string[];       // Stage 4: word pair IDs
  stars: number;
  lastVisitedAt: string; // ISO date
}

function defaultProgress(name: string): GameProgress {
  return {
    name,
    currentStage: 1,
    stageCompletion: { 1: false, 2: false, 3: false, 4: false },
    completedLetters: [],
    mathSolved: [],
    completedUrduLetters: [],
    wordsMatched: [],
    stars: 0,
    lastVisitedAt: new Date().toISOString().split("T")[0],
  };
}

export function getGameProgress(name?: string): GameProgress {
  if (typeof window === "undefined") {
    return defaultProgress(name || "Friend");
  }
  try {
    const raw = localStorage.getItem(GAME_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as GameProgress;
      // If caller supplies a new name, override it
      if (name && parsed.name !== name) parsed.name = name;
      // Defensive: ensure the shape is complete (migration from older versions)
      return { ...defaultProgress(parsed.name), ...parsed };
    }
  } catch {
    /* corrupt data — reset */
  }
  return defaultProgress(name || "Friend");
}

export function saveGameProgress(progress: GameProgress): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(GAME_KEY, JSON.stringify(progress));
}

export function isStageUnlocked(progress: GameProgress, stage: 1 | 2 | 3 | 4): boolean {
  if (stage === 1) return true;
  // A stage is unlocked if the previous stage is complete
  const prev = (stage - 1) as 1 | 2 | 3;
  return progress.stageCompletion[prev] === true;
}

export function completeStage(progress: GameProgress, stage: 1 | 2 | 3 | 4): GameProgress {
  const nextStage = (stage < 4 ? stage + 1 : 4) as 1 | 2 | 3 | 4;
  return {
    ...progress,
    stageCompletion: { ...progress.stageCompletion, [stage]: true },
    currentStage: progress.currentStage <= stage && stage < 4 ? nextStage : progress.currentStage,
    lastVisitedAt: new Date().toISOString().split("T")[0],
  };
}

export function addStars(progress: GameProgress, count: number): GameProgress {
  return { ...progress, stars: progress.stars + count };
}

export function resetGameProgress(name: string): GameProgress {
  const fresh = defaultProgress(name);
  saveGameProgress(fresh);
  return fresh;
}
