"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { Bot, Calculator, BookOpen, Sparkles, Star, Flame, Trophy } from "lucide-react";
import KidsLayout from "../components/KidsLayout";
import {
  getKidProfile, updateStreak, saveProfile, getProgressSummary,
  checkBadges, BADGES, KidProfile, Badge,
} from "@/lib/kids/progress";

const stagger = { animate: { transition: { staggerChildren: 0.1 } } };
const fadeInUp = { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } };

const MODULES = [
  {
    href: "/kids/chat",
    emoji: "🦊",
    titleUrdu: "اردو دوست",
    title: "Urdu Dost",
    subtitle: "Baat karo apne Urdu dost se!",
    subtitleUrdu: "!بات کرو اپنے اردو دوست سے",
    icon: Bot,
    gradient: "from-green-400 to-emerald-500",
    bg: "bg-green-50",
    ring: "ring-green-300",
  },
  {
    href: "/kids/math",
    emoji: "🧮",
    titleUrdu: "حساب کھیل",
    title: "Hisaab Khel",
    subtitle: "Ginti, jama, tafreeq seekho!",
    subtitleUrdu: "!گنتی، جمع، تفریق سیکھو",
    icon: Calculator,
    gradient: "from-blue-400 to-indigo-500",
    bg: "bg-blue-50",
    ring: "ring-blue-300",
  },
  {
    href: "/kids/reading",
    emoji: "📖",
    titleUrdu: "پڑھو لکھو",
    title: "Padho Likhho",
    subtitle: "Urdu harf aur lafz seekho!",
    subtitleUrdu: "!اردو حرف اور لفظ سیکھو",
    icon: BookOpen,
    gradient: "from-orange-400 to-amber-500",
    bg: "bg-orange-50",
    ring: "ring-orange-300",
  },
  {
    href: "/kids/stories",
    emoji: "📕",
    titleUrdu: "کہانیاں",
    title: "Kahaniyan",
    subtitle: "Mazedaar kahaniyan sunno!",
    subtitleUrdu: "!مزیدار کہانیاں سنو",
    icon: Sparkles,
    gradient: "from-purple-400 to-pink-500",
    bg: "bg-purple-50",
    ring: "ring-purple-300",
  },
];

export default function KidsDashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<KidProfile | null>(null);
  const [summary, setSummary] = useState<ReturnType<typeof getProgressSummary> | null>(null);
  const [newBadges, setNewBadges] = useState<Badge[]>([]);

  useEffect(() => {
    const p = getKidProfile();
    if (!p) { router.push("/kids"); return; }
    const updated = updateStreak(p);
    const { profile: checked, newBadges: nb } = checkBadges(updated);
    saveProfile(checked);
    setProfile(checked);
    setSummary(getProgressSummary(checked));
    if (nb.length > 0) setNewBadges(nb);
  }, [router]);

  if (!profile || !summary) return null;

  const earnedBadges = BADGES.filter((b) => profile.badges.includes(b.id));

  return (
    <KidsLayout title="Dashboard">
      {/* Welcome */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 text-center">
        <h1 className="text-2xl font-extrabold text-gray-800">
          !سلام، {profile.name}
        </h1>
        <p className="text-gray-500 text-sm">Salaam, {profile.name}! What do you want to learn today?</p>
      </motion.div>

      {/* New badge popup */}
      {newBadges.length > 0 && (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="mb-6 bg-gradient-to-r from-yellow-100 to-orange-100 border-2 border-yellow-300 rounded-2xl p-4 text-center"
        >
          <p className="text-sm font-bold text-orange-600 mb-2">🎉 New Badge Earned!</p>
          {newBadges.map((b) => (
            <div key={b.id} className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full mx-1">
              <span className="text-2xl">{b.emoji}</span>
              <div className="text-left">
                <p className="font-bold text-gray-800 text-sm">{b.name}</p>
                <p className="text-xs text-gray-500">{b.description}</p>
              </div>
            </div>
          ))}
        </motion.div>
      )}

      {/* Progress bar */}
      <motion.div {...fadeInUp} className="mb-6 card p-4 border-2 border-purple-100">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-bold text-gray-700">Overall Progress</span>
          <span className="text-sm font-extrabold text-purple-600">{summary.overallPercent}%</span>
        </div>
        <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${summary.overallPercent}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        <div className="grid grid-cols-4 gap-2 mt-3 text-center text-xs text-gray-500">
          <div><span className="font-bold text-blue-600">{summary.mathProblems}</span> Math</div>
          <div><span className="font-bold text-orange-600">{summary.lettersLearned}/{summary.totalLetters}</span> Letters</div>
          <div><span className="font-bold text-green-600">{summary.wordsLearned}/{summary.totalWords}</span> Words</div>
          <div><span className="font-bold text-purple-600">{summary.storiesCompleted}/{summary.totalStories}</span> Stories</div>
        </div>
      </motion.div>

      {/* Module cards */}
      <motion.div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8" variants={stagger} initial="initial" animate="animate">
        {MODULES.map((mod) => (
          <Link key={mod.href} href={mod.href}>
            <motion.div
              variants={fadeInUp}
              className={`card card-hover p-5 border-2 ${mod.bg} cursor-pointer ring-0 hover:ring-4 ${mod.ring} transition-all`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${mod.gradient} flex items-center justify-center shrink-0`}>
                  <mod.icon className="w-7 h-7 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-lg">{mod.emoji}</span>
                    <h3 className="font-extrabold text-gray-800">{mod.title}</h3>
                  </div>
                  <p className="text-xs text-orange-600 font-bold mb-1" dir="rtl">{mod.titleUrdu}</p>
                  <p className="text-gray-500 text-sm">{mod.subtitle}</p>
                </div>
              </div>
            </motion.div>
          </Link>
        ))}
      </motion.div>

      {/* Badges */}
      <div className="card p-5 border-2 border-yellow-100">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="w-5 h-5 text-yellow-500" />
          <h2 className="font-extrabold text-gray-800">Badges ({earnedBadges.length}/{BADGES.length})</h2>
        </div>
        {earnedBadges.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-4">
            Complete activities to earn badges! 🏆
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {earnedBadges.map((b) => (
              <div key={b.id} className="bg-yellow-50 border border-yellow-200 rounded-xl px-3 py-2 flex items-center gap-2" title={b.description}>
                <span className="text-xl">{b.emoji}</span>
                <span className="text-xs font-bold text-gray-700">{b.name}</span>
              </div>
            ))}
            {/* Locked badges (greyed out) */}
            {BADGES.filter((b) => !profile.badges.includes(b.id)).slice(0, 3).map((b) => (
              <div key={b.id} className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 flex items-center gap-2 opacity-50" title={b.description}>
                <span className="text-xl grayscale">🔒</span>
                <span className="text-xs font-bold text-gray-400">{b.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3 mt-6">
        <div className="card p-3 text-center border-2 border-yellow-100">
          <Star className="w-6 h-6 text-yellow-500 fill-yellow-500 mx-auto mb-1" />
          <p className="text-2xl font-extrabold text-yellow-700">{profile.stars}</p>
          <p className="text-xs text-gray-500">Stars</p>
        </div>
        <div className="card p-3 text-center border-2 border-orange-100">
          <Flame className="w-6 h-6 text-orange-500 mx-auto mb-1" />
          <p className="text-2xl font-extrabold text-orange-700">{profile.streak}</p>
          <p className="text-xs text-gray-500">Day Streak</p>
        </div>
        <div className="card p-3 text-center border-2 border-purple-100">
          <Trophy className="w-6 h-6 text-purple-500 mx-auto mb-1" />
          <p className="text-2xl font-extrabold text-purple-700">{profile.level}</p>
          <p className="text-xs text-gray-500">Level</p>
        </div>
      </div>
    </KidsLayout>
  );
}
