// ── Kids Progress Engine ── localStorage-based gamification

const STORAGE_KEY = "ustaad_ai_kids_profile";

export interface KidProfile {
  name: string;
  stars: number;
  level: number;
  streak: number;
  lastVisit: string; // ISO date
  badges: string[];
  completed: {
    math: string[];
    reading: string[];
    stories: string[];
    chatMessages: number;
  };
}

export interface Badge {
  id: string;
  name: string;
  nameUrdu: string;
  emoji: string;
  description: string;
  requirement: number;
  module: string;
}

export const BADGES: Badge[] = [
  { id: "first_star", name: "First Star", nameUrdu: "پہلا ستارہ", emoji: "⭐", description: "Earn your first star", requirement: 1, module: "general" },
  { id: "star_collector", name: "Star Collector", nameUrdu: "ستارہ جمع کرنے والا", emoji: "🌟", description: "Earn 50 stars", requirement: 50, module: "general" },
  { id: "math_starter", name: "Math Starter", nameUrdu: "حساب شروع", emoji: "🔢", description: "Solve 10 math problems", requirement: 10, module: "math" },
  { id: "math_whiz", name: "Math Whiz", nameUrdu: "حساب کا ماہر", emoji: "🧮", description: "Solve 50 math problems", requirement: 50, module: "math" },
  { id: "letter_explorer", name: "Letter Explorer", nameUrdu: "حرف مہم جو", emoji: "📝", description: "Learn 10 Urdu letters", requirement: 10, module: "reading" },
  { id: "letter_master", name: "Letter Master", nameUrdu: "حرف کا استاد", emoji: "📚", description: "Learn all 38 Urdu letters", requirement: 38, module: "reading" },
  { id: "word_learner", name: "Word Learner", nameUrdu: "لفظ سیکھنے والا", emoji: "📖", description: "Learn 20 Urdu words", requirement: 20, module: "reading" },
  { id: "storyteller", name: "Storyteller", nameUrdu: "کہانی کار", emoji: "📕", description: "Complete 3 stories", requirement: 3, module: "stories" },
  { id: "story_master", name: "Story Master", nameUrdu: "کہانیوں کا بادشاہ", emoji: "👑", description: "Complete all stories", requirement: 5, module: "stories" },
  { id: "chatterbox", name: "Chatterbox", nameUrdu: "باتونی", emoji: "💬", description: "Send 20 chat messages", requirement: 20, module: "chat" },
  { id: "best_friend", name: "Best Friend", nameUrdu: "پکا دوست", emoji: "🤝", description: "Send 50 chat messages", requirement: 50, module: "chat" },
  { id: "streak_3", name: "3 Day Streak", nameUrdu: "3 دن لگاتار", emoji: "🔥", description: "Visit 3 days in a row", requirement: 3, module: "streak" },
  { id: "streak_7", name: "Week Warrior", nameUrdu: "ہفتے کا ہیرو", emoji: "💪", description: "Visit 7 days in a row", requirement: 7, module: "streak" },
];

function defaultProfile(name: string): KidProfile {
  return {
    name,
    stars: 0,
    level: 1,
    streak: 1,
    lastVisit: new Date().toISOString().split("T")[0],
    badges: [],
    completed: { math: [], reading: [], stories: [], chatMessages: 0 },
  };
}

export function getKidProfile(): KidProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as KidProfile;
  } catch {
    return null;
  }
}

export function saveProfile(profile: KidProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

export function createProfile(name: string): KidProfile {
  const profile = defaultProfile(name);
  saveProfile(profile);
  return profile;
}

export function updateStreak(profile: KidProfile): KidProfile {
  const today = new Date().toISOString().split("T")[0];
  const last = profile.lastVisit;
  if (last === today) return profile;

  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  const newStreak = last === yesterday ? profile.streak + 1 : 1;
  return { ...profile, streak: newStreak, lastVisit: today };
}

export function addStars(profile: KidProfile, count: number): KidProfile {
  const newStars = profile.stars + count;
  const newLevel = Math.floor(newStars / 50) + 1;
  return { ...profile, stars: newStars, level: newLevel };
}

export function completeItem(profile: KidProfile, module: "math" | "reading" | "stories", id: string): KidProfile {
  const list = profile.completed[module];
  if (list.includes(id)) return profile;
  return {
    ...profile,
    completed: { ...profile.completed, [module]: [...list, id] },
  };
}

export function addChatMessage(profile: KidProfile): KidProfile {
  return {
    ...profile,
    completed: { ...profile.completed, chatMessages: profile.completed.chatMessages + 1 },
  };
}

export function checkBadges(profile: KidProfile): { profile: KidProfile; newBadges: Badge[] } {
  const newBadges: Badge[] = [];
  const earned = new Set(profile.badges);

  for (const badge of BADGES) {
    if (earned.has(badge.id)) continue;
    let value = 0;
    switch (badge.module) {
      case "general": value = profile.stars; break;
      case "math": value = profile.completed.math.length; break;
      case "reading": {
        const letters = profile.completed.reading.filter((id) => id.startsWith("letter_")).length;
        const words = profile.completed.reading.filter((id) => id.startsWith("word_")).length;
        value = badge.id === "word_learner" ? words : letters;
        break;
      }
      case "stories": value = profile.completed.stories.length; break;
      case "chat": value = profile.completed.chatMessages; break;
      case "streak": value = profile.streak; break;
    }
    if (value >= badge.requirement) {
      earned.add(badge.id);
      newBadges.push(badge);
    }
  }

  return {
    profile: { ...profile, badges: Array.from(earned) },
    newBadges,
  };
}

export function getProgressSummary(profile: KidProfile) {
  const totalLetters = 38;
  const totalWords = 40;
  const totalStories = 5;
  return {
    mathProblems: profile.completed.math.length,
    lettersLearned: profile.completed.reading.filter((id) => id.startsWith("letter_")).length,
    wordsLearned: profile.completed.reading.filter((id) => id.startsWith("word_")).length,
    storiesCompleted: profile.completed.stories.length,
    chatMessages: profile.completed.chatMessages,
    totalLetters,
    totalWords,
    totalStories,
    overallPercent: Math.min(100, Math.round(
      ((profile.completed.math.length / 30) * 25 +
        (profile.completed.reading.filter((id) => id.startsWith("letter_")).length / totalLetters) * 25 +
        (profile.completed.reading.filter((id) => id.startsWith("word_")).length / totalWords) * 25 +
        (profile.completed.stories.length / totalStories) * 25)
    )),
  };
}
