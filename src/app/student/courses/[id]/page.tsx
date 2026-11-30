"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap, ArrowLeft, Users, Calendar, Clock, Loader2,
  LogOut, BookOpen, FileText, User, Megaphone, Pin,
  ClipboardList, Timer, Send, Check, X,
  AlertCircle, Video, Download, File, Sparkles, ChevronDown,
  Brain, HelpCircle, Trophy, RotateCcw, Zap,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

type Tab = "overview" | "notices" | "materials" | "assignments" | "quiz" | "attendance";

interface CourseDetail {
  id: string; title: string; description: string; subject: string;
  coverColor: string; schedule: { days: string[]; time: string };
  maxCapacity?: number; syllabus: string; joinCode: string;
  teacherId: string; teacherName: string; enrolledCount: number;
  isEnrolled: boolean; createdAt: string;
}
interface Notice { id: string; title: string; content: string; isPinned: boolean; teacherName: string; createdAt: string; }
interface Material { id: string; title: string; description: string; fileName: string; fileType: string; fileSize: number; filePath: string; aiNotes: string; aiNotesStatus: "none" | "generating" | "done" | "error"; teacherName: string; createdAt: string; }
interface Assignment { id: string; title: string; description: string; dueDate: string; maxMarks?: number; teacherName: string; hasSubmitted: boolean; submissionGrade?: { grade: number | null; status: string; feedback: string }; createdAt: string; isOverdue?: boolean; }
interface PastSession { id: string; title: string; createdAt: string; wasPresent: boolean; }

export default function StudentCourseDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, logout, isAuthenticated } = useAuth();
  const courseId = params.id as string;
  const [tab, setTab] = useState<Tab>("overview");

  // Shared
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Notices
  const [notices, setNotices] = useState<Notice[]>([]);

  // Materials
  const [materials, setMaterials] = useState<Material[]>([]);
  const [viewNotesFor, setViewNotesFor] = useState<string | null>(null);

  // Assignments
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submitForId, setSubmitForId] = useState<string | null>(null);
  const [submitText, setSubmitText] = useState("");
  const [submitLink, setSubmitLink] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [viewFeedbackFor, setViewFeedbackFor] = useState<string | null>(null);

  // Quiz
  const [quizQuestions, setQuizQuestions] = useState<{ question: string; options: string[]; correctIndex: number; explanation: string }[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizTopic, setQuizTopic] = useState("");
  const [quizActive, setQuizActive] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [quizHistory, setQuizHistory] = useState<{ id: string; topic: string; score: number; total: number; percentage: number; createdAt: string }[]>([]);

  // Live Quiz Session (teacher-published)
  const [liveQuiz, setLiveQuiz] = useState<{ id: string; title: string; questionCount: number; alreadyAttempted: boolean; questions: { question: string; options: string[] }[] } | null>(null);
  const [liveQuizActive, setLiveQuizActive] = useState(false); // student is actively taking the live quiz
  const [liveQuizAnswers, setLiveQuizAnswers] = useState<Record<number, number>>({});
  const [liveQuizSubmitted, setLiveQuizSubmitted] = useState(false);
  const [liveQuizReview, setLiveQuizReview] = useState<{ question: string; options: string[]; correctIndex: number; explanation: string; yourAnswer: number }[]>([]);
  const [liveQuizScore, setLiveQuizScore] = useState<{ score: number; total: number; percentage: number } | null>(null);
  const [liveQuizSubmitting, setLiveQuizSubmitting] = useState(false);

  // Fetch quiz history
  const fetchQuizHistory = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/quiz/results`, { cache: "no-store" }); if (r.ok) setQuizHistory((await r.json()).results); } catch {}
  }, [courseId]);

  // Fetch live quiz session
  const fetchLiveQuiz = useCallback(async () => {
    try {
      const r = await fetch(`/api/courses/${courseId}/quiz/session`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d.active && d.session) {
          setLiveQuiz({ id: d.session.id, title: d.session.title, questionCount: d.session.questionCount, alreadyAttempted: d.session.alreadyAttempted, questions: d.session.questions });
        } else {
          setLiveQuiz(null);
          // If session ended while student was in quiz, unlock
          if (liveQuizActive && !liveQuizSubmitted) { setLiveQuizActive(false); }
        }
      }
    } catch {}
  }, [courseId, liveQuizActive, liveQuizSubmitted]);

  // Attendance
  const [activeSession, setActiveSession] = useState<{
    id: string; expiresAt: string; remainingSeconds: number;
    recordCount: number; hasMarked: boolean;
  } | null>(null);
  const [isMarking, setIsMarking] = useState(false);
  const [pastSessions, setPastSessions] = useState<PastSession[]>([]);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Live class for this course
  const [liveClass, setLiveClass] = useState<{
    id: string;
    title: string;
    teacherName: string;
    courseId: string | null;
  } | null>(null);

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
  }, [isAuthenticated, router]);

  // Data fetchers
  const fetchCourse = useCallback(async () => {
    try {
      const r = await fetch(`/api/courses/${courseId}`, { cache: "no-store" });
      if (!r.ok) { router.push("/student"); return; }
      const d = await r.json();
      if (!d.course.isEnrolled) { router.push("/student"); return; }
      setCourse(d.course);
    } catch { router.push("/student"); } finally { setIsLoading(false); }
  }, [courseId, router]);

  const fetchNotices = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/notices`, { cache: "no-store" }); if (r.ok) setNotices((await r.json()).notices); } catch {}
  }, [courseId]);

  const fetchMaterials = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/materials`, { cache: "no-store" }); if (r.ok) setMaterials((await r.json()).materials); } catch {}
  }, [courseId]);

  const fetchAssignments = useCallback(async () => {
    try {
      const r = await fetch(`/api/courses/${courseId}/assignments`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        // Overdue status depends on the current time, so it is computed here
        // in the fetch handler rather than during render (react-hooks/purity).
        const now = Date.now();
        setAssignments(
          d.assignments.map((a: Assignment) => ({
            ...a,
            isOverdue: new Date(a.dueDate).getTime() < now,
          }))
        );
      }
    } catch {}
  }, [courseId]);

  const fetchActiveAttendance = useCallback(async () => {
    try {
      const r = await fetch(`/api/courses/${courseId}/attendance/active`, { cache: "no-store" });
      if (r.ok) { const d = await r.json(); setActiveSession(d.active ? d.session : null); }
    } catch {}
  }, [courseId]);

  const fetchHistory = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/attendance/history`, { cache: "no-store" }); if (r.ok) setPastSessions((await r.json()).sessions); } catch {}
  }, [courseId]);

  // Poll for a live class started for this course
  const checkLiveClass = useCallback(async () => {
    try {
      const r = await fetch("/api/classroom/active", { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        setLiveClass(
          d.active && d.classroom && d.classroom.courseId === courseId
            ? d.classroom
            : null
        );
      }
    } catch {}
  }, [courseId]);

  useEffect(() => {
    // First check deferred to a macrotask so setState is not called
    // synchronously inside the effect (react-hooks/set-state-in-effect).
    const initial = setTimeout(checkLiveClass, 0);
    const interval = setInterval(checkLiveClass, 5000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [checkLiveClass]);

  useEffect(() => {
    // Deferred to a macrotask so setState is not called synchronously
    // inside the effect (react-hooks/set-state-in-effect).
    const initial = setTimeout(() => {
      fetchCourse(); fetchNotices(); fetchMaterials(); fetchAssignments();
      fetchActiveAttendance(); fetchHistory(); fetchQuizHistory(); fetchLiveQuiz();
    }, 0);
    return () => clearTimeout(initial);
  }, [fetchCourse, fetchNotices, fetchMaterials, fetchAssignments, fetchActiveAttendance, fetchHistory, fetchQuizHistory, fetchLiveQuiz]);

  // Poll for live quiz sessions every 5 seconds
  useEffect(() => {
    const interval = setInterval(fetchLiveQuiz, 5000);
    return () => clearInterval(interval);
  }, [fetchLiveQuiz]);

  // Lock navigation when live quiz is active (beforeunload)
  useEffect(() => {
    if (!liveQuizActive || liveQuizSubmitted) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "You have an active quiz in progress. Are you sure you want to leave? Your progress will be lost.";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [liveQuizActive, liveQuizSubmitted]);

  // Countdown timer (keyed on the session id so the interval is not reset
  // on every tick)
  const activeSessionId = activeSession?.id;
  useEffect(() => {
    if (!activeSessionId) return;
    countdownRef.current = setInterval(() => {
      setActiveSession((prev) => {
        if (!prev) return null;
        const remaining = Math.max(0, Math.floor((new Date(prev.expiresAt).getTime() - Date.now()) / 1000));
        if (remaining <= 0) { clearInterval(countdownRef.current!); return null; }
        return { ...prev, remainingSeconds: remaining };
      });
    }, 1000);
    return () => { if (countdownRef.current) clearInterval(countdownRef.current); };
  }, [activeSessionId]);

  // Assignment submit handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitForId || (!submitText.trim() && !submitLink.trim())) return;
    setIsSubmitting(true);
    setSubmitError("");
    try {
      const r = await fetch(`/api/courses/${courseId}/assignments/${submitForId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ textContent: submitText, linkUrl: submitLink }),
      });
      if (!r.ok) {
        const d = await r.json();
        setSubmitError(d.error || "Submission failed");
        return;
      }
      // Update local state
      setAssignments((prev) => prev.map((a) => a.id === submitForId ? { ...a, hasSubmitted: true } : a));
      setSubmitForId(null);
      setSubmitText("");
      setSubmitLink("");
    } catch {
      setSubmitError("Network error");
    } finally { setIsSubmitting(false); }
  };

  // Quiz generation handler
  const generateQuiz = async () => {
    setQuizLoading(true);
    setQuizError("");
    setQuizQuestions([]);
    setQuizAnswers({});
    setQuizSubmitted(false);
    try {
      const r = await fetch(`/api/courses/${courseId}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: quizTopic || undefined }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({ error: "Quiz generation failed" }));
        setQuizError(d.error || "Failed to generate quiz. Please try again.");
        return;
      }
      const d = await r.json();
      setQuizQuestions(d.questions);
      setQuizActive(true);
    } catch {
      setQuizError("Network error. Please check your connection and try again.");
    } finally {
      setQuizLoading(false);
    }
  };
  const selectQuizAnswer = (qIndex: number, optIndex: number) => {
    if (quizSubmitted) return;
    setQuizAnswers((prev) => ({ ...prev, [qIndex]: optIndex }));
  };
  const submitQuiz = async () => {
    setQuizSubmitted(true);
    // Save result to database
    try {
      await fetch(`/api/courses/${courseId}/quiz/results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: quizQuestions, answers: Object.values(quizAnswers), topic: quizTopic }),
      });
      fetchQuizHistory();
    } catch {}
  };
  const quizScore = quizSubmitted ? quizQuestions.reduce((acc, q, i) => acc + (quizAnswers[i] === q.correctIndex ? 1 : 0), 0) : 0;

  // Live quiz handlers
  const startLiveQuiz = () => {
    if (!liveQuiz || liveQuiz.alreadyAttempted || liveQuiz.questions.length === 0) return;
    setLiveQuizActive(true);
    setLiveQuizAnswers({});
    setLiveQuizSubmitted(false);
    setLiveQuizReview([]);
    setLiveQuizScore(null);
    // Auto-switch to quiz tab
    setTab("quiz");
  };
  const submitLiveQuiz = async () => {
    if (!liveQuiz || liveQuizSubmitting) return;
    setLiveQuizSubmitting(true);
    try {
      const r = await fetch(`/api/courses/${courseId}/quiz/session/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: Object.values(liveQuizAnswers) }),
      });
      if (r.ok) {
        const d = await r.json();
        setLiveQuizSubmitted(true);
        setLiveQuizScore({ score: d.score, total: d.total, percentage: d.percentage });
        setLiveQuizReview(d.review || []);
        fetchQuizHistory();
        fetchLiveQuiz();
      }
    } catch {} finally { setLiveQuizSubmitting(false); }
  };

  // Mark attendance handler
  const markAttendance = async () => {
    setIsMarking(true);
    try {
      const r = await fetch(`/api/courses/${courseId}/attendance/mark`, { method: "POST" });
      if (r.ok) {
        setActiveSession((prev) => prev ? { ...prev, hasMarked: true, recordCount: prev.recordCount + 1 } : null);
        fetchHistory();
      }
    } catch {} finally { setIsMarking(false); }
  };

  if (!user || isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
    </div>
  );
  if (!course) return null;

  const tabs: { id: Tab; label: string; icon: typeof BookOpen }[] = [
    { id: "overview", label: "Overview", icon: BookOpen },
    { id: "notices", label: "Notice Board", icon: Megaphone },
    { id: "materials", label: "Materials", icon: File },
    { id: "assignments", label: "Assignments", icon: ClipboardList },
    { id: "quiz", label: "AI Quiz", icon: Brain },
    { id: "attendance", label: "Attendance", icon: Timer },
  ];

  const formatCountdown = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-blue-100 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link href="/student" className="p-2 text-gray-400 hover:text-purple-600 rounded-lg hover:bg-purple-50">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <Link href="/" className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
                <span className="text-lg font-extrabold text-gradient-primary">Ustaad AI</span>
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right">
                <p className="font-semibold text-gray-800 text-sm">{user.name}</p>
                <p className="text-xs text-gray-500">Student</p>
              </div>
              <button onClick={() => { logout(); router.push("/"); }} className="p-2 text-gray-500 hover:text-red-500">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Course Banner */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className={`rounded-2xl bg-gradient-to-br ${course.coverColor} p-8 text-white mb-6 relative overflow-hidden`}>
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative z-10">
            <span className="inline-block text-xs font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full mb-3">
              {course.subject}
            </span>
            <h1 className="text-3xl font-extrabold mb-2">{course.title}</h1>
            {course.description && <p className="text-white/85 text-sm max-w-2xl">{course.description}</p>}
            <div className="flex flex-wrap items-center gap-4 mt-4">
              <span className="flex items-center gap-1.5 text-sm text-white/90">
                <User className="w-4 h-4" /> {course.teacherName}
              </span>
              {course.schedule?.days?.length > 0 && (
                <span className="flex items-center gap-1.5 text-sm text-white/90">
                  <Calendar className="w-4 h-4" /> {course.schedule.days.join(", ")}{course.schedule.time && ` at ${course.schedule.time}`}
                </span>
              )}
              <span className="flex items-center gap-1.5 text-sm text-white/90">
                <Users className="w-4 h-4" /> {course.enrolledCount} students
              </span>
            </div>
            {liveClass && (
              <button
                onClick={() => router.push(`/classroom/${liveClass.id}`)}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-white text-gray-900 font-bold rounded-xl hover:bg-white/90 transition-colors text-sm shadow-lg"
              >
                <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
                Class is live — Join Now
                <Video className="w-4 h-4" />
              </button>
            )}
          </div>
        </motion.div>

        {/* Live Quiz Banner */}
        {liveQuiz && !liveQuizActive && (
          <motion.div initial={{ scale: 0.98 }} animate={{ scale: 1 }} className={`mb-6 p-4 rounded-2xl text-white shadow-lg flex items-center justify-between gap-4 ${
            liveQuiz.alreadyAttempted
              ? "bg-gradient-to-r from-gray-500 to-gray-600"
              : "bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500"
          }`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                <Brain className="w-7 h-7 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-lg">{liveQuiz.title}</p>
                  {!liveQuiz.alreadyAttempted && <span className="w-2.5 h-2.5 bg-white rounded-full animate-pulse" />}
                </div>
                <p className="text-white/80 text-sm">
                  {liveQuiz.alreadyAttempted
                    ? "You have already completed this quiz."
                    : `${liveQuiz.questionCount} questions · Your teacher published this quiz. You have one attempt.`}
                </p>
              </div>
            </div>
            {!liveQuiz.alreadyAttempted && (
              <button onClick={startLiveQuiz} className="px-6 py-2.5 bg-white text-purple-600 font-bold rounded-xl hover:bg-white/90 transition-colors text-sm shrink-0 flex items-center gap-2">
                <Zap className="w-4 h-4" />Start Quiz
              </button>
            )}
          </motion.div>
        )}
        <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-gray-200 mb-8">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold transition-all ${
                tab === t.id
                  ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md"
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              }`}>
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="card p-6">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-5 h-5 text-orange-500" />
                  <h2 className="text-lg font-extrabold text-gray-800">Syllabus</h2>
                </div>
                {course.syllabus ? (
                  <div className="text-gray-600 text-sm whitespace-pre-wrap leading-relaxed">{course.syllabus}</div>
                ) : (
                  <p className="text-gray-400 text-sm">No syllabus added yet.</p>
                )}
              </div>
            </div>
            <div className="space-y-6">
              <div className="card p-6 space-y-3">
                <h3 className="font-bold text-gray-800 text-sm">Course Details</h3>
                <div className="flex items-center gap-3 text-sm">
                  <BookOpen className="w-4 h-4 text-purple-500" />
                  <span className="text-gray-600">{course.subject}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <User className="w-4 h-4 text-blue-500" />
                  <span className="text-gray-600">{course.teacherName}</span>
                </div>
                {course.schedule?.days?.length > 0 && (
                  <div className="flex items-center gap-3 text-sm">
                    <Calendar className="w-4 h-4 text-blue-500" />
                    <span className="text-gray-600">{course.schedule.days.join(", ")}</span>
                  </div>
                )}
                {course.schedule?.time && (
                  <div className="flex items-center gap-3 text-sm">
                    <Clock className="w-4 h-4 text-green-500" />
                    <span className="text-gray-600">{course.schedule.time}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-gray-100 text-xs text-gray-400">
                  Created {new Date(course.createdAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* NOTICES TAB — CORK BOARD */}
        {tab === "notices" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <Megaphone className="w-5 h-5 text-purple-500" />
              <h2 className="text-lg font-extrabold text-gray-800">Notice Board</h2>
            </div>

            {/* Cork Board */}
            <div className="rounded-2xl p-1.5 shadow-2xl" style={{ background: "linear-gradient(135deg, #8B6914 0%, #6B4E0A 50%, #8B6914 100%)" }}>
              <div className="rounded-xl p-6 min-h-[400px] relative" style={{ background: "repeating-conic-gradient(#4a7c3f 0% 25%, #3d6b34 0% 50%) 0 0 / 20px 20px, #4a7c3f" }}>
                <div className="text-center mb-6">
                  <span className="inline-block bg-white/15 backdrop-blur-sm px-5 py-2 rounded-full text-white font-extrabold text-sm tracking-wide uppercase border border-white/20">
                    📌 Notice Board
                  </span>
                </div>

                {notices.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-white/60">
                    <Megaphone className="w-12 h-12 mb-3" />
                    <p className="font-medium">No notices yet.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {notices.map((n, i) => (
                      <motion.div
                        key={n.id}
                        initial={{ opacity: 0, y: 20, rotate: -1 }}
                        animate={{ opacity: 1, y: 0, rotate: (i % 3 - 1) * 1.2 }}
                        className="relative bg-white rounded-sm shadow-lg p-5 pb-6"
                        style={{ boxShadow: "2px 4px 12px rgba(0,0,0,0.3)" }}
                      >
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full shadow-md" style={{ background: n.isPinned ? "radial-gradient(circle at 35% 35%, #ff6b6b, #c0392b)" : "radial-gradient(circle at 35% 35%, #ffd93d, #f39c12)" }} />
                        {n.isPinned && (
                          <span className="absolute top-2 right-2 text-[10px] font-bold uppercase bg-red-100 text-red-600 px-2 py-0.5 rounded-full flex items-center gap-1"><Pin className="w-3 h-3" />Pinned</span>
                        )}
                        <h3 className="font-bold text-gray-800 mt-3 mb-1.5 text-base leading-tight">{n.title}</h3>
                        <p className="text-gray-700 text-sm whitespace-pre-wrap leading-relaxed">{n.content}</p>
                        <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-100">
                          <span className="text-xs text-gray-400">— {n.teacherName}</span>
                          <span className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleDateString()}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MATERIALS TAB */}
        {tab === "materials" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <File className="w-5 h-5 text-indigo-500" />
              <h2 className="text-lg font-extrabold text-gray-800">Course Materials</h2>
            </div>

            {materials.length === 0 ? (
              <div className="card p-8 text-center">
                <File className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No materials uploaded yet.</p>
              </div>
            ) : materials.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2"><FileText className="w-4 h-4 text-indigo-500 shrink-0" />{m.title}</h3>
                    {m.description && <p className="text-gray-500 text-sm mt-1">{m.description}</p>}
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      <span className="font-mono bg-gray-100 px-2 py-0.5 rounded">{m.fileType.split("/").pop()?.toUpperCase()}</span>
                      <span>{(m.fileSize / 1024).toFixed(0)} KB</span>
                      <span>by {m.teacherName}</span>
                    </div>
                  </div>
                  <a href={m.filePath} download={m.fileName} className="p-2 text-indigo-500 hover:bg-indigo-50 rounded-lg shrink-0 ml-2" title="Download">
                    <Download className="w-5 h-5" />
                  </a>
                </div>

                {/* AI Notes */}
                {m.aiNotesStatus === "done" && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => setViewNotesFor(viewNotesFor === m.id ? null : m.id)}
                      className="text-xs font-bold text-purple-500 hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${viewNotesFor === m.id ? "rotate-180" : ""}`} />
                      {viewNotesFor === m.id ? "Hide AI Notes" : "View AI Notes"}
                    </button>
                    {viewNotesFor === m.id && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 p-4 bg-purple-50 rounded-xl text-sm text-gray-700 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                        {m.aiNotes}
                      </motion.div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}

        {/* ASSIGNMENTS TAB */}
        {tab === "assignments" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <ClipboardList className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-extrabold text-gray-800">Assignments</h2>
            </div>
            {assignments.length === 0 ? (
              <div className="card p-8 text-center">
                <ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No assignments yet.</p>
              </div>
            ) : assignments.map((a) => {
              const overdue = a.isOverdue;
              return (
                <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-bold text-gray-800">{a.title}</h3>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-gray-400">
                        <span className={`flex items-center gap-1 ${overdue ? "text-red-500" : ""}`}>
                          <Clock className="w-3 h-3" />
                          Due: {new Date(a.dueDate).toLocaleString()}
                          {overdue && " (Overdue)"}
                        </span>
                        {a.maxMarks && <span>Max: {a.maxMarks} marks</span>}
                      </div>
                    </div>
                    {a.hasSubmitted ? (
                      <div className="flex items-center gap-2 shrink-0">
                        {a.submissionGrade?.status === "done" && a.submissionGrade.grade !== null ? (
                          <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> {a.submissionGrade.grade}/{a.maxMarks || 10}
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center gap-1">
                            <Check className="w-3 h-3" /> Submitted
                          </span>
                        )}
                      </div>
                    ) : overdue ? (
                      <span className="px-3 py-1 bg-red-100 text-red-600 text-xs font-bold rounded-full shrink-0">
                        Closed
                      </span>
                    ) : (
                      <button
                        onClick={() => { setSubmitForId(a.id); setSubmitText(""); setSubmitLink(""); setSubmitError(""); }}
                        className="btn-primary text-xs px-4 py-2 flex items-center gap-1 shrink-0"
                      >
                        <Send className="w-3 h-3" /> Submit
                      </button>
                    )}
                  </div>
                  {a.description && <p className="text-gray-600 text-sm">{a.description}</p>}

                  {/* AI Feedback for graded submissions */}
                  {a.hasSubmitted && a.submissionGrade?.status === "done" && a.submissionGrade.feedback && (() => {
                    let fb: { overall?: string; strengths?: string; improvements?: string } = {};
                    try { fb = JSON.parse(a.submissionGrade.feedback); } catch {}
                    return fb.overall ? (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <button onClick={() => setViewFeedbackFor(viewFeedbackFor === a.id ? null : a.id)} className="text-xs font-bold text-purple-500 hover:underline flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${viewFeedbackFor === a.id ? "rotate-180" : ""}`} />
                          {viewFeedbackFor === a.id ? "Hide AI Feedback" : "View AI Feedback"}
                        </button>
                        {viewFeedbackFor === a.id && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-2 p-3 bg-purple-50 rounded-lg text-xs space-y-1.5 overflow-hidden">
                            <p className="text-gray-700">{fb.overall}</p>
                            {fb.strengths && <p className="text-green-700"><strong>Strengths:</strong> {fb.strengths}</p>}
                            {fb.improvements && <p className="text-amber-700"><strong>Improve:</strong> {fb.improvements}</p>}
                          </motion.div>
                        )}
                      </div>
                    ) : null;
                  })()}

                  {/* Submit form (inline) */}
                  <AnimatePresence>
                    {submitForId === a.id && (
                      <motion.form
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        onSubmit={handleSubmit}
                        className="mt-4 pt-4 border-t border-gray-100 space-y-3 overflow-hidden"
                      >
                        {submitError && (
                          <div className="p-2 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" /> {submitError}
                          </div>
                        )}
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">Your Answer</label>
                          <textarea
                            value={submitText}
                            onChange={(e) => setSubmitText(e.target.value)}
                            placeholder="Type your response here..."
                            rows={4}
                            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none resize-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">Link (optional)</label>
                          <input
                            type="url"
                            value={submitLink}
                            onChange={(e) => setSubmitLink(e.target.value)}
                            placeholder="https://..."
                            className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button type="submit" disabled={isSubmitting || (!submitText.trim() && !submitLink.trim())}
                            className="btn-primary text-sm px-5 py-2 disabled:opacity-60 flex items-center gap-2">
                            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            Submit
                          </button>
                          <button type="button" onClick={() => setSubmitForId(null)}
                            className="btn-secondary text-sm px-4 py-2">
                            Cancel
                          </button>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* AI QUIZ TAB */}
        {tab === "quiz" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-800 flex items-center gap-2"><Brain className="w-5 h-5 text-purple-500" />AI Quiz</h2>
              {quizActive && (
                <button onClick={() => { setQuizActive(false); setQuizQuestions([]); setQuizAnswers({}); setQuizSubmitted(false); }} className="btn-secondary text-sm px-4 py-2 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4" />New Quiz
                </button>
              )}
            </div>

            {!quizActive && !quizLoading && (
              <div className="card p-8 text-center">
                <HelpCircle className="w-14 h-14 text-purple-300 mx-auto mb-4" />
                <h3 className="font-bold text-gray-700 text-lg mb-2">Test Your Knowledge</h3>
                <p className="text-gray-500 text-sm mb-6">AI will generate 5 multiple-choice questions based on this course.</p>
                <div className="max-w-md mx-auto space-y-4">
                  <input
                    type="text"
                    value={quizTopic}
                    onChange={(e) => setQuizTopic(e.target.value)}
                    placeholder="Specific topic (optional)"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none"
                  />
                  <button onClick={generateQuiz} className="w-full btn-primary py-3 text-center flex items-center justify-center gap-2 font-bold">
                    <Sparkles className="w-5 h-5" />Generate Quiz
                  </button>
                </div>
                {quizError && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                    <p className="text-red-600 text-sm font-medium">{quizError}</p>
                    <button onClick={generateQuiz} className="mt-2 text-xs font-bold text-red-600 hover:text-red-800 underline">Try Again</button>
                  </div>
                )}
              </div>
            )}

            {quizLoading && (
              <div className="card p-12 text-center">
                <Loader2 className="w-10 h-10 text-purple-500 animate-spin mx-auto mb-3" />
                <p className="text-gray-500 font-medium">Generating questions...</p>
              </div>
            )}

            {quizActive && quizQuestions.length > 0 && (
              <>
                {/* Progress + Score */}
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-gray-700">
                      {quizSubmitted ? `Score: ${quizScore}/${quizQuestions.length}` : `${Object.keys(quizAnswers).length}/${quizQuestions.length} answered`}
                    </span>
                    {quizSubmitted && (
                      <span className={`text-sm font-bold px-3 py-1 rounded-full ${quizScore >= 4 ? "bg-green-100 text-green-700" : quizScore >= 2 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-600"}`}>
                        {quizScore >= 4 ? "Excellent!" : quizScore >= 2 ? "Good try!" : "Keep studying!"}
                      </span>
                    )}
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all" style={{ width: `${quizSubmitted ? (quizScore / quizQuestions.length) * 100 : (Object.keys(quizAnswers).length / quizQuestions.length) * 100}%` }} />
                  </div>
                </div>

                {/* Questions */}
                {quizQuestions.map((q, qi) => (
                  <motion.div key={qi} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: qi * 0.1 }} className="card p-6">
                    <div className="flex items-start gap-3 mb-4">
                      <span className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 text-white rounded-lg flex items-center justify-center font-bold text-sm shrink-0">{qi + 1}</span>
                      <h3 className="font-bold text-gray-800 text-sm leading-relaxed">{q.question}</h3>
                    </div>
                    <div className="space-y-2 ml-11">
                      {q.options.map((opt, oi) => {
                        const isSelected = quizAnswers[qi] === oi;
                        const isCorrect = q.correctIndex === oi;
                        let optClass = "p-3 rounded-xl border-2 text-sm cursor-pointer transition-all";
                        if (quizSubmitted) {
                          if (isCorrect) optClass += " border-green-500 bg-green-50 text-green-800 font-semibold";
                          else if (isSelected && !isCorrect) optClass += " border-red-400 bg-red-50 text-red-700";
                          else optClass += " border-gray-200 text-gray-500";
                        } else {
                          optClass += isSelected ? " border-purple-500 bg-purple-50 text-purple-800 font-semibold" : " border-gray-200 hover:border-purple-300 hover:bg-purple-50/50 text-gray-700";
                        }
                        return (
                          <button key={oi} onClick={() => selectQuizAnswer(qi, oi)} className={`${optClass} w-full text-left flex items-center gap-3`}>
                            <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 ${isSelected ? "border-purple-500 bg-purple-500 text-white" : "border-gray-300 text-gray-500"}`}>
                              {String.fromCharCode(65 + oi)}
                            </span>
                            <span className="flex-1">{opt}</span>
                            {quizSubmitted && isCorrect && <Check className="w-4 h-4 text-green-600 shrink-0" />}
                            {quizSubmitted && isSelected && !isCorrect && <X className="w-4 h-4 text-red-500 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="ml-11 mt-3 p-3 bg-blue-50 rounded-lg text-xs text-blue-800">
                        <strong>Explanation:</strong> {q.explanation}
                      </motion.div>
                    )}
                  </motion.div>
                ))}

                {/* Submit button */}
                {!quizSubmitted && (
                  <button
                    onClick={submitQuiz}
                    disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                    className="w-full btn-primary py-3 text-center disabled:opacity-50 flex items-center justify-center gap-2 font-bold"
                  >
                    <Trophy className="w-5 h-5" />Submit Quiz ({Object.keys(quizAnswers).length}/{quizQuestions.length} answered)
                  </button>
                )}

                {/* Score summary */}
                {quizSubmitted && (
                  <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="card p-8 text-center bg-gradient-to-r from-purple-50 to-pink-50">
                    <Trophy className={`w-14 h-14 mx-auto mb-3 ${quizScore >= 4 ? "text-yellow-500" : "text-gray-400"}`} />
                    <p className="text-3xl font-extrabold text-gray-800 mb-1">{quizScore}/{quizQuestions.length}</p>
                    <p className="text-gray-500 text-sm mb-4">
                      {quizScore >= 4 ? "Outstanding work!" : quizScore >= 2 ? "Good effort, keep learning!" : "Review the material and try again!"}
                    </p>
                    <button onClick={generateQuiz} className="btn-primary px-6 py-2 inline-flex items-center gap-2">
                      <RotateCcw className="w-4 h-4" />Try Another Quiz
                    </button>
                  </motion.div>
                )}
              </>
            )}

            {/* Quiz History */}
            {quizHistory.length > 0 && (
              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-purple-500" />
                  Quiz History
                </h3>
                <div className="space-y-2">
                  {quizHistory.map((q) => (
                    <div key={q.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{q.topic || "General Quiz"}</p>
                        <p className="text-xs text-gray-400">{new Date(q.createdAt).toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-gray-700">{q.score}/{q.total}</span>
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                          q.percentage >= 80 ? "bg-green-100 text-green-700" : q.percentage >= 50 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-600"
                        }`}>{q.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
                {quizHistory.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100 text-center">
                    <p className="text-sm text-gray-500">Average: <span className="font-bold text-purple-600">{Math.round(quizHistory.reduce((a, q) => a + q.percentage, 0) / quizHistory.length)}%</span> across {quizHistory.length} quizzes</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ATTENDANCE TAB */}
        {tab === "attendance" && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Active session card */}
            {activeSession ? (
              <motion.div initial={{ scale: 0.98 }} animate={{ scale: 1 }}
                className={`card p-6 ring-2 ${activeSession.hasMarked ? "ring-blue-400" : "ring-green-400"}`}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse" />
                      <span className="text-sm font-bold text-green-600">Attendance Active</span>
                    </div>
                    <p className="text-gray-500 text-sm">{activeSession.recordCount} students marked so far</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-extrabold font-mono text-green-600">
                      {formatCountdown(activeSession.remainingSeconds)}
                    </p>
                    <p className="text-xs text-gray-400">remaining</p>
                  </div>
                </div>
                {activeSession.hasMarked ? (
                  <div className="flex items-center gap-2 text-green-600 font-bold text-sm bg-green-50 p-3 rounded-xl">
                    <Check className="w-5 h-5" /> Your attendance has been marked!
                  </div>
                ) : (
                  <button
                    onClick={markAttendance}
                    disabled={isMarking}
                    className="w-full btn-primary py-3 text-center disabled:opacity-60 flex items-center justify-center gap-2 font-bold"
                  >
                    {isMarking ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
                    Mark Attendance
                  </button>
                )}
              </motion.div>
            ) : (
              <div className="card p-6 text-center">
                <Timer className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500 font-medium">No active attendance session</p>
                <p className="text-gray-400 text-sm mt-1">Your teacher will open attendance during class.</p>
              </div>
            )}

            {/* Past sessions history */}
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-purple-500" />
                Attendance History
              </h3>
              {pastSessions.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">No past sessions yet.</p>
              ) : (
                <div className="space-y-2">
                  {pastSessions.map((s) => (
                    <motion.div key={s.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                        s.wasPresent ? "bg-green-500" : "bg-red-400"
                      }`}>
                        {s.wasPresent ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">{s.title}</p>
                        <p className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleString()}</p>
                      </div>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        s.wasPresent
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-600"
                      }`}>
                        {s.wasPresent ? "Present" : "Absent"}
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Locked Live Quiz Overlay — fullscreen, prevents navigation */}
      <AnimatePresence>
        {liveQuizActive && (
          <motion.div
            className="fixed inset-0 z-[100] bg-gray-900/95 backdrop-blur-md overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="min-h-screen py-6 px-4">
              {/* Quiz Header */}
              <div className="max-w-2xl mx-auto">
                <div className="bg-white rounded-2xl p-5 mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl flex items-center justify-center">
                      <Brain className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="font-extrabold text-gray-800">{liveQuiz!.title}</h2>
                      <p className="text-xs text-gray-400">
                        {liveQuizSubmitted
                          ? "Quiz submitted — review your answers below"
                          : `${Object.keys(liveQuizAnswers).length}/${liveQuiz!.questionCount} answered · One attempt only`}
                      </p>
                    </div>
                  </div>
                  {liveQuizSubmitted && (
                    <button onClick={() => { setLiveQuizActive(false); }} className="px-4 py-2 bg-gray-100 text-gray-700 font-bold rounded-xl text-sm hover:bg-gray-200 transition-colors">
                      Close
                    </button>
                  )}
                  {!liveQuizSubmitted && (
                    <div className="flex items-center gap-2 text-amber-500 text-xs font-bold">
                      <AlertCircle className="w-4 h-4" />
                      Do not close this window
                    </div>
                  )}
                </div>

                {/* Score summary after submit */}
                {liveQuizSubmitted && liveQuizScore && (
                  <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-white rounded-2xl p-8 text-center mb-4">
                    <Trophy className={`w-14 h-14 mx-auto mb-3 ${liveQuizScore.percentage >= 80 ? "text-yellow-500" : "text-gray-400"}`} />
                    <p className="text-3xl font-extrabold text-gray-800 mb-1">{liveQuizScore.score}/{liveQuizScore.total}</p>
                    <p className="text-gray-500 text-sm">
                      {liveQuizScore.percentage >= 80 ? "Excellent work!" : liveQuizScore.percentage >= 50 ? "Good effort, keep learning!" : "Review the material and try again next time!"}
                    </p>
                  </motion.div>
                )}

                {/* Questions */}
                <div className="space-y-4">
                  {(liveQuizSubmitted ? liveQuizReview : liveQuiz!.questions).map((q: any, qi: number) => {
                    const isSelected = (idx: number) => liveQuizSubmitted ? q.yourAnswer === idx : liveQuizAnswers[qi] === idx;
                    return (
                      <motion.div key={qi} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: qi * 0.08 }} className="bg-white rounded-2xl p-6">
                        <div className="flex items-start gap-3 mb-4">
                          <span className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-500 text-white rounded-lg flex items-center justify-center font-bold text-sm shrink-0">{qi + 1}</span>
                          <h3 className="font-bold text-gray-800 text-sm leading-relaxed">{q.question}</h3>
                        </div>
                        <div className="space-y-2 ml-11">
                          {q.options.map((opt: string, oi: number) => {
                            let optClass = "p-3 rounded-xl border-2 text-sm transition-all";
                            if (liveQuizSubmitted) {
                              if (q.correctIndex === oi) optClass += " border-green-500 bg-green-50 text-green-800 font-semibold";
                              else if (isSelected(oi) && q.correctIndex !== oi) optClass += " border-red-400 bg-red-50 text-red-700";
                              else optClass += " border-gray-200 text-gray-500";
                            } else {
                              optClass += isSelected(oi) ? " border-purple-500 bg-purple-50 text-purple-800 font-semibold cursor-pointer" : " border-gray-200 hover:border-purple-300 hover:bg-purple-50/50 text-gray-700 cursor-pointer";
                            }
                            return (
                              <button key={oi} onClick={() => { if (!liveQuizSubmitted) setLiveQuizAnswers((p) => ({ ...p, [qi]: oi })); }}
                                className={`${optClass} w-full text-left flex items-center gap-3`}>
                                <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 ${
                                  isSelected(oi) ? "border-purple-500 bg-purple-500 text-white" : "border-gray-300 text-gray-500"
                                }`}>{String.fromCharCode(65 + oi)}</span>
                                <span className="flex-1">{opt}</span>
                                {liveQuizSubmitted && q.correctIndex === oi && <Check className="w-4 h-4 text-green-600 shrink-0" />}
                                {liveQuizSubmitted && isSelected(oi) && q.correctIndex !== oi && <X className="w-4 h-4 text-red-500 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                        {liveQuizSubmitted && q.explanation && (
                          <div className="ml-11 mt-3 p-3 bg-blue-50 rounded-lg text-xs text-blue-800">
                            <strong>Explanation:</strong> {q.explanation}
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                {/* Submit button */}
                {!liveQuizSubmitted && (
                  <div className="mt-6 mb-8">
                    <button
                      onClick={submitLiveQuiz}
                      disabled={Object.keys(liveQuizAnswers).length < liveQuiz!.questionCount || liveQuizSubmitting}
                      className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 text-white py-4 rounded-2xl font-bold text-lg disabled:opacity-50 flex items-center justify-center gap-2 hover:shadow-lg transition-all"
                    >
                      {liveQuizSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trophy className="w-5 h-5" />}
                      {liveQuizSubmitting ? "Submitting..." : `Submit Quiz (${Object.keys(liveQuizAnswers).length}/${liveQuiz!.questionCount} answered)`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
