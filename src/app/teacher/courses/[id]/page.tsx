"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  GraduationCap, ArrowLeft, Users, Calendar, Clock, Copy, Check, Video, Loader2,
  LogOut, Hash, BookOpen, FileText, Trash2, X, User, Mail, UserPlus,
  Megaphone, Pin, ClipboardList, Timer, ChevronDown, ChevronRight,
  ExternalLink, Send, AlertCircle, Upload, Sparkles, Download, File,
  Brain, Trophy, BarChart3, Zap,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

type Tab = "overview" | "notices" | "materials" | "assignments" | "quiz" | "progress" | "attendance";

interface CourseDetail { id: string; title: string; description: string; subject: string; coverColor: string; schedule: { days: string[]; time: string }; maxCapacity?: number; syllabus: string; joinCode: string; teacherId: string; teacherName: string; enrolledCount: number; isOwner: boolean; createdAt: string; }
interface Student { id: string; name: string; email: string; enrolledAt: string; }
interface Notice { id: string; title: string; content: string; isPinned: boolean; teacherName: string; createdAt: string; }
interface Assignment { id: string; title: string; description: string; dueDate: string; maxMarks?: number; teacherName: string; submissionCount: number; createdAt: string; }
interface Submission { id: string; studentName: string; textContent: string; linkUrl: string; aiGrade: number | null; aiFeedback: string; aiGradingStatus: "none" | "grading" | "done" | "error"; submittedAt: string; }
interface Material { id: string; title: string; description: string; fileName: string; fileType: string; fileSize: number; filePath: string; aiNotes: string; aiNotesStatus: "none" | "generating" | "done" | "error"; teacherName: string; createdAt: string; }
interface AttendanceSessionInfo { id: string; title: string; expiresAt: string; isActive: boolean; createdAt: string; }
interface AttendanceStudent { id: string; name: string; email: string; present: boolean; markedAt: string | null; }
interface AttendanceSummary { total: number; present: number; absent: number; }

export default function CourseDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, logout, isAuthenticated } = useAuth();
  const courseId = params.id as string;
  const [tab, setTab] = useState<Tab>("overview");

  // Shared state
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Notices
  const [notices, setNotices] = useState<Notice[]>([]);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeContent, setNoticeContent] = useState("");
  const [noticePinned, setNoticePinned] = useState(false);
  const [isPostingNotice, setIsPostingNotice] = useState(false);

  // Materials
  const [materials, setMaterials] = useState<Material[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [matTitle, setMatTitle] = useState("");
  const [matDesc, setMatDesc] = useState("");
  const [matFile, setMatFile] = useState<File | null>(null);
  const [viewNotesFor, setViewNotesFor] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Assignments
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [aTitle, setATitle] = useState("");
  const [aDesc, setADesc] = useState("");
  const [aDue, setADue] = useState("");
  const [aMarks, setAMarks] = useState("");
  const [isCreatingA, setIsCreatingA] = useState(false);
  const [viewSubsFor, setViewSubsFor] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoadingSubs, setIsLoadingSubs] = useState(false);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [expandedFeedback, setExpandedFeedback] = useState<string | null>(null);

  // Quiz
  const [quizResults, setQuizResults] = useState<{ id: string; studentName: string; topic: string; score: number; total: number; percentage: number; createdAt: string }[]>([]);
  const [quizGenMaterialId, setQuizGenMaterialId] = useState<string>("");
  const [quizGenLoading, setQuizGenLoading] = useState(false);
  const [quizGenPreview, setQuizGenPreview] = useState<{ question: string; options: string[]; correctIndex: number; explanation: string }[]>([]);
  const [publishedSession, setPublishedSession] = useState<{ id: string; title: string; questionCount: number; attempts: { studentName: string; score: number; total: number; percentage: number }[] } | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Progress
  const [progressData, setProgressData] = useState<{ students: { studentId: string; studentName: string; quizAverage: number; assignmentAverage: number; overallAverage: number; totalQuizzes: number; totalAssignments: number; quizzes: { score: number; total: number; percentage: number; topic: string; date: string }[]; assignments: { title: string; grade: number; maxMarks: number; percentage: number; date: string }[] }[]; totalStudents: number; classAverage: number } | null>(null);
  const [isLoadingProgress, setIsLoadingProgress] = useState(false);

  // Attendance
  const [activeSession, setActiveSession] = useState<{ id: string; expiresAt: string; remainingSeconds: number; recordCount: number } | null>(null);
  const [attDuration, setAttDuration] = useState(5);
  const [isOpening, setIsOpening] = useState(false);
  const [sessionDetail, setSessionDetail] = useState<{ session: AttendanceSessionInfo; students: AttendanceStudent[]; summary: AttendanceSummary } | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [pastSessions, setPastSessions] = useState<{ id: string; title: string; createdAt: string; summary: { present: number; absent: number; total: number } }[]>([]);
  const [isLoadingPast, setIsLoadingPast] = useState(false);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { if (!isAuthenticated) router.push("/login"); }, [isAuthenticated, router]);

  const fetchCourse = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}`, { cache: "no-store" }); if (!r.ok) { router.push("/teacher"); return; } setCourse((await r.json()).course); } catch { router.push("/teacher"); } finally { setIsLoading(false); }
  }, [courseId, router]);

  const fetchStudents = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/students`, { cache: "no-store" }); if (r.ok) setStudents((await r.json()).students); } catch {}
  }, [courseId]);

  const fetchNotices = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/notices`, { cache: "no-store" }); if (r.ok) setNotices((await r.json()).notices); } catch {}
  }, [courseId]);

  const fetchMaterials = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/materials`, { cache: "no-store" }); if (r.ok) setMaterials((await r.json()).materials); } catch {}
  }, [courseId]);

  const fetchAssignments = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/assignments`, { cache: "no-store" }); if (r.ok) setAssignments((await r.json()).assignments); } catch {}
  }, [courseId]);

  const fetchActiveAttendance = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/attendance/active`, { cache: "no-store" }); if (r.ok) { const d = await r.json(); setActiveSession(d.active ? d.session : null); } } catch {}
  }, [courseId]);

  const fetchPastSessions = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/attendance/history`, { cache: "no-store" }); if (r.ok) setPastSessions((await r.json()).sessions); } catch {}
  }, [courseId]);

  useEffect(() => { fetchCourse(); fetchStudents(); fetchNotices(); fetchMaterials(); fetchAssignments(); fetchActiveAttendance(); fetchPastSessions(); }, [fetchCourse, fetchStudents, fetchNotices, fetchMaterials, fetchAssignments, fetchActiveAttendance, fetchPastSessions]);

  // Countdown timer for active attendance
  useEffect(() => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (!activeSession) return;
    countdownRef.current = setInterval(() => {
      setActiveSession((prev) => {
        if (!prev) return null;
        const remaining = Math.max(0, Math.floor((new Date(prev.expiresAt).getTime() - Date.now()) / 1000));
        if (remaining <= 0) { clearInterval(countdownRef.current!); return null; }
        return { ...prev, remainingSeconds: remaining };
      });
    }, 1000);
    return () => { if (countdownRef.current) clearInterval(countdownRef.current); };
  }, [activeSession?.id]);

  const copyJoinCode = () => { if (!course) return; navigator.clipboard.writeText(course.joinCode); setCopiedCode(true); setTimeout(() => setCopiedCode(false), 2000); };
  const handleStartClass = async () => { if (!course) return; setIsStarting(true); try { const r = await fetch("/api/classroom/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: course.title, courseId: course.id }) }); const d = await r.json(); if (!r.ok) throw new Error(); router.push(`/classroom/${d.classroom.id}`); } catch { setIsStarting(false); } };

  // Notice handlers
  const postNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) return;
    setIsPostingNotice(true);
    try { const r = await fetch(`/api/courses/${courseId}/notices`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: noticeTitle, content: noticeContent, isPinned: noticePinned }) }); if (r.ok) { setNoticeTitle(""); setNoticeContent(""); setNoticePinned(false); fetchNotices(); } } catch {} finally { setIsPostingNotice(false); }
  };
  const deleteNotice = async (noticeId: string) => { try { const r = await fetch(`/api/courses/${courseId}/notices/${noticeId}`, { method: "DELETE" }); if (r.ok) fetchNotices(); } catch {} };

  // Material handlers
  const uploadMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matFile || !matTitle.trim()) return;
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", matFile);
      fd.append("title", matTitle);
      fd.append("description", matDesc);
      const r = await fetch(`/api/courses/${courseId}/materials`, { method: "POST", body: fd });
      if (r.ok) {
        setMatTitle(""); setMatDesc(""); setMatFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setShowUploadForm(false);
        fetchMaterials();
      }
    } catch {} finally { setIsUploading(false); }
  };
  const deleteMaterial = async (matId: string) => {
    try { const r = await fetch(`/api/courses/${courseId}/materials/${matId}`, { method: "DELETE" }); if (r.ok) fetchMaterials(); } catch {}
  };
  const generateNotes = async (matId: string) => {
    setMaterials((prev) => prev.map((m) => m.id === matId ? { ...m, aiNotesStatus: "generating" } : m));
    try {
      const r = await fetch(`/api/courses/${courseId}/materials/${matId}`, { method: "POST" });
      if (r.ok) { const d = await r.json(); setMaterials((prev) => prev.map((m) => m.id === matId ? { ...m, aiNotes: d.notes, aiNotesStatus: "done" } : m)); }
      else { setMaterials((prev) => prev.map((m) => m.id === matId ? { ...m, aiNotesStatus: "error" } : m)); }
    } catch { setMaterials((prev) => prev.map((m) => m.id === matId ? { ...m, aiNotesStatus: "error" } : m)); }
  };

  // Assignment handlers
  const createAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim() || !aDue) return;
    setIsCreatingA(true);
    try { const r = await fetch(`/api/courses/${courseId}/assignments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: aTitle, description: aDesc, dueDate: aDue, maxMarks: aMarks ? parseInt(aMarks) : undefined }) }); if (r.ok) { setATitle(""); setADesc(""); setADue(""); setAMarks(""); setShowAssignForm(false); fetchAssignments(); } } catch {} finally { setIsCreatingA(false); }
  };
  const deleteAssignment = async (aId: string) => { try { const r = await fetch(`/api/courses/${courseId}/assignments/${aId}`, { method: "DELETE" }); if (r.ok) fetchAssignments(); } catch {} };
  const viewSubmissions = async (aId: string) => {
    if (viewSubsFor === aId) { setViewSubsFor(null); return; }
    setViewSubsFor(aId); setIsLoadingSubs(true);
    try { const r = await fetch(`/api/courses/${courseId}/assignments/${aId}/submissions`, { cache: "no-store" }); if (r.ok) setSubmissions((await r.json()).submissions); } catch {} finally { setIsLoadingSubs(false); }
  };
  const gradeSubmission = async (sId: string, aId: string) => {
    setGradingId(sId);
    try {
      const r = await fetch(`/api/courses/${courseId}/assignments/${aId}/submissions/${sId}/grade`, { method: "POST" });
      if (r.ok) {
        const d = await r.json();
        setSubmissions((prev) => prev.map((s) => s.id === sId ? { ...s, aiGrade: d.grade, aiFeedback: JSON.stringify(d.feedback), aiGradingStatus: "done" as const } : s));
      } else {
        setSubmissions((prev) => prev.map((s) => s.id === sId ? { ...s, aiGradingStatus: "error" as const } : s));
      }
    } catch {
      setSubmissions((prev) => prev.map((s) => s.id === sId ? { ...s, aiGradingStatus: "error" as const } : s));
    } finally { setGradingId(null); }
  };

  // Quiz handlers
  const fetchQuizResults = useCallback(async () => {
    try { const r = await fetch(`/api/courses/${courseId}/quiz/results`, { cache: "no-store" }); if (r.ok) setQuizResults((await r.json()).results); } catch {}
  }, [courseId]);

  const fetchActiveSession = useCallback(async () => {
    try {
      const r = await fetch(`/api/courses/${courseId}/quiz/session`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        if (d.active && d.session) {
          setPublishedSession({ id: d.session.id, title: d.session.title, questionCount: d.session.questions?.length || 0, attempts: d.session.attempts || [] });
        } else {
          setPublishedSession(null);
        }
      }
    } catch {}
  }, [courseId]);

  const publishQuiz = async () => {
    if (quizGenPreview.length === 0) return;
    setIsPublishing(true);
    try {
      const r = await fetch(`/api/courses/${courseId}/quiz/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: quizGenPreview, title: materials.find((m) => m.id === quizGenMaterialId)?.title || "Quiz" }),
      });
      if (r.ok) {
        const d = await r.json();
        setPublishedSession({ id: d.session.id, title: d.session.title, questionCount: d.session.questionCount, attempts: [] });
        fetchQuizResults();
      }
    } catch {} finally { setIsPublishing(false); }
  };

  const endQuizSession = async () => {
    try {
      const r = await fetch(`/api/courses/${courseId}/quiz/session/end`, { method: "POST" });
      if (r.ok) setPublishedSession(null);
    } catch {}
  };
  const generateQuizFromMaterial = async () => {
    setQuizGenLoading(true);
    setQuizGenPreview([]);
    try {
      const r = await fetch(`/api/courses/${courseId}/quiz/from-material`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ materialId: quizGenMaterialId || undefined }),
      });
      if (r.ok) { const d = await r.json(); setQuizGenPreview(d.questions); }
    } catch {} finally { setQuizGenLoading(false); }
  };

  // Progress handler
  const fetchProgress = useCallback(async () => {
    setIsLoadingProgress(true);
    try { const r = await fetch(`/api/courses/${courseId}/progress`, { cache: "no-store" }); if (r.ok) setProgressData(await r.json()); } catch {} finally { setIsLoadingProgress(false); }
  }, [courseId]);

  // Auto-fetch quiz results, active session, and progress when their tabs are selected
  useEffect(() => { if (tab === "quiz") { fetchQuizResults(); fetchActiveSession(); } }, [tab, fetchQuizResults, fetchActiveSession]);
  useEffect(() => { if (tab === "progress") fetchProgress(); }, [tab, fetchProgress]);

  // Attendance handlers
  const openAttendance = async () => {
    setIsOpening(true);
    try { const r = await fetch(`/api/courses/${courseId}/attendance/open`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ durationMinutes: attDuration }) }); if (r.ok) { const d = await r.json(); setActiveSession(d.session); fetchPastSessions(); } } catch {} finally { setIsOpening(false); }
  };
  const loadSessionDetail = async (sessionId: string) => {
    if (selectedSessionId === sessionId) { setSelectedSessionId(null); setSessionDetail(null); return; }
    setSelectedSessionId(sessionId); setIsLoadingPast(true);
    try { const r = await fetch(`/api/courses/${courseId}/attendance/${sessionId}`, { cache: "no-store" }); if (r.ok) setSessionDetail(await r.json()); } catch {} finally { setIsLoadingPast(false); }
  };

  if (!user || isLoading) return <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-pink-50"><Loader2 className="w-8 h-8 text-purple-500 animate-spin" /></div>;
  if (!course) return null;

  const tabs: { id: Tab; label: string; icon: typeof BookOpen }[] = [
    { id: "overview", label: "Overview", icon: BookOpen },
    { id: "notices", label: "Notice Board", icon: Megaphone },
    { id: "materials", label: "Materials", icon: File },
    { id: "assignments", label: "Assignments", icon: ClipboardList },
    { id: "quiz", label: "Quiz Portal", icon: Brain },
    { id: "progress", label: "Progress", icon: BarChart3 },
    { id: "attendance", label: "Attendance", icon: Timer },
  ];

  const formatCountdown = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
      <header className="bg-white/80 backdrop-blur-lg border-b border-purple-100 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link href="/teacher" className="p-2 text-gray-400 hover:text-purple-600 rounded-lg hover:bg-purple-50"><ArrowLeft className="w-5 h-5" /></Link>
              <Link href="/" className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center"><GraduationCap className="w-5 h-5 text-white" /></div>
                <span className="text-lg font-extrabold text-gradient-primary">Ustaad AI</span>
              </Link>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden sm:block text-right"><p className="font-semibold text-gray-800 text-sm">{user.name}</p><p className="text-xs text-gray-500">Teacher</p></div>
              <button onClick={() => { logout(); router.push("/"); }} className="p-2 text-gray-500 hover:text-red-500"><LogOut className="w-5 h-5" /></button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Banner */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`rounded-2xl bg-gradient-to-br ${course.coverColor} p-8 text-white mb-6 relative overflow-hidden`}>
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative z-10">
            <span className="inline-block text-xs font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full mb-3">{course.subject}</span>
            <h1 className="text-3xl font-extrabold mb-2">{course.title}</h1>
            {course.description && <p className="text-white/85 text-sm max-w-2xl">{course.description}</p>}
            <div className="flex flex-wrap items-center gap-4 mt-4">
              <span className="flex items-center gap-1.5 text-sm text-white/90"><User className="w-4 h-4" /> {course.teacherName}</span>
              {course.schedule?.days?.length > 0 && <span className="flex items-center gap-1.5 text-sm text-white/90"><Calendar className="w-4 h-4" /> {course.schedule.days.join(", ")}{course.schedule.time && ` at ${course.schedule.time}`}</span>}
              <span className="flex items-center gap-1.5 text-sm text-white/90"><Users className="w-4 h-4" /> {course.enrolledCount}{course.maxCapacity ? `/${course.maxCapacity}` : ""} students</span>
            </div>
          </div>
        </motion.div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button onClick={handleStartClass} disabled={isStarting} className="btn-primary flex items-center gap-2 px-6 py-3 disabled:opacity-60">{isStarting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Video className="w-5 h-5" />}{isStarting ? "Starting..." : "Start Live Class"}</button>
          <button onClick={copyJoinCode} className="btn-secondary flex items-center gap-2 px-5 py-3"><Hash className="w-5 h-5" /><span className="font-mono font-bold">{course.joinCode}</span>{copiedCode ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}</button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-xl p-1 shadow-sm border border-gray-200 mb-8">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold transition-all ${tab === t.id ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md" : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="card p-6">
                <div className="flex items-center gap-2 mb-4"><FileText className="w-5 h-5 text-orange-500" /><h2 className="text-lg font-extrabold text-gray-800">Syllabus</h2></div>
                {course.syllabus ? <div className="text-gray-600 text-sm whitespace-pre-wrap leading-relaxed">{course.syllabus}</div> : <p className="text-gray-400 text-sm">No syllabus added yet.</p>}
              </div>
              <div className="card p-6">
                <div className="flex items-center gap-2 mb-4"><Users className="w-5 h-5 text-blue-500" /><h2 className="text-lg font-extrabold text-gray-800">Enrolled Students ({course.enrolledCount})</h2></div>
                {students.length === 0 ? <div className="text-center py-8"><UserPlus className="w-10 h-10 text-gray-300 mx-auto mb-2" /><p className="text-gray-400 text-sm">No students yet. Share code <span className="font-mono font-bold text-purple-500">{course.joinCode}</span></p></div> : (
                  <div className="space-y-2">{students.map((s, i) => (<motion.div key={s.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm">{s.name.substring(0, 2).toUpperCase()}</div>
                    <div className="flex-1"><p className="font-semibold text-gray-800 text-sm">{s.name}</p><p className="text-gray-400 text-xs flex items-center gap-1"><Mail className="w-3 h-3" />{s.email}</p></div>
                    <span className="text-xs text-gray-400">{new Date(s.enrolledAt).toLocaleDateString()}</span>
                  </motion.div>))}</div>
                )}
              </div>
            </div>
            <div className="space-y-6">
              <div className="card p-6 text-center">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-400 mb-2">Join Code</p>
                <p className="text-4xl font-extrabold font-mono text-purple-600 tracking-widest mb-3">{course.joinCode}</p>
                <button onClick={copyJoinCode} className="btn-secondary text-sm px-5 py-2 inline-flex items-center gap-2">{copiedCode ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}{copiedCode ? "Copied!" : "Copy"}</button>
              </div>
              <div className="card p-6 space-y-3">
                <h3 className="font-bold text-gray-800 text-sm">Course Details</h3>
                <div className="flex items-center gap-3 text-sm"><BookOpen className="w-4 h-4 text-purple-500" /><span className="text-gray-600">{course.subject}</span></div>
                {course.schedule?.days?.length > 0 && <div className="flex items-center gap-3 text-sm"><Calendar className="w-4 h-4 text-blue-500" /><span className="text-gray-600">{course.schedule.days.join(", ")}</span></div>}
                {course.schedule?.time && <div className="flex items-center gap-3 text-sm"><Clock className="w-4 h-4 text-green-500" /><span className="text-gray-600">{course.schedule.time}</span></div>}
                <div className="pt-3 border-t border-gray-100 text-xs text-gray-400">Created {new Date(course.createdAt).toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        )}

        {/* NOTICES TAB — CORK BOARD */}
        {tab === "notices" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <form onSubmit={postNotice} className="card p-6 space-y-4">
              <div className="flex items-center gap-2 mb-2"><Megaphone className="w-5 h-5 text-purple-500" /><h2 className="text-lg font-extrabold text-gray-800">Post Notice</h2></div>
              <input type="text" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} placeholder="Notice title" className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none" required />
              <textarea value={noticeContent} onChange={(e) => setNoticeContent(e.target.value)} placeholder="Write your notice..." rows={3} className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none resize-none" required />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                  <input type="checkbox" checked={noticePinned} onChange={(e) => setNoticePinned(e.target.checked)} className="rounded border-gray-300 text-purple-500 focus:ring-purple-500" />
                  <Pin className="w-4 h-4" /> Pin to top
                </label>
                <button type="submit" disabled={isPostingNotice} className="btn-primary text-sm px-5 py-2 disabled:opacity-60 flex items-center gap-2">{isPostingNotice ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}Post</button>
              </div>
            </form>

            {/* Cork Board */}
            <div className="rounded-2xl p-1.5 shadow-2xl" style={{ background: "linear-gradient(135deg, #8B6914 0%, #6B4E0A 50%, #8B6914 100%)" }}>
              <div className="rounded-xl p-6 min-h-[400px] relative" style={{ background: "repeating-conic-gradient(#4a7c3f 0% 25%, #3d6b34 0% 50%) 0 0 / 20px 20px, #4a7c3f" }}>
                {/* Board title */}
                <div className="text-center mb-6">
                  <span className="inline-block bg-white/15 backdrop-blur-sm px-5 py-2 rounded-full text-white font-extrabold text-sm tracking-wide uppercase border border-white/20">
                    📌 Notice Board
                  </span>
                </div>

                {notices.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-white/60">
                    <Megaphone className="w-12 h-12 mb-3" />
                    <p className="font-medium">No notices pinned yet.</p>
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
                        {/* Pushpin */}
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
                        <button onClick={() => deleteNotice(n.id)} className="absolute top-2 left-2 p-1 text-gray-300 hover:text-red-500 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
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
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-800 flex items-center gap-2"><File className="w-5 h-5 text-indigo-500" />Course Materials</h2>
              <button onClick={() => setShowUploadForm(!showUploadForm)} className="btn-primary text-sm px-4 py-2 flex items-center gap-2">{showUploadForm ? "Cancel" : <><Upload className="w-4 h-4" />Upload Material</>}</button>
            </div>

            {showUploadForm && (
              <form onSubmit={uploadMaterial} className="card p-6 space-y-4">
                <input type="text" value={matTitle} onChange={(e) => setMatTitle(e.target.value)} placeholder="Material title (e.g., Chapter 5 Slides)" className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none" required />
                <textarea value={matDesc} onChange={(e) => setMatDesc(e.target.value)} placeholder="Brief description for AI notes generation (topics covered, key concepts...)" rows={3} className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-indigo-500 focus:outline-none resize-none" />
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Upload File</label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-indigo-200 rounded-xl p-6 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/50 transition-colors"
                  >
                    {matFile ? (
                      <div className="flex items-center justify-center gap-2 text-indigo-600">
                        <FileText className="w-5 h-5" />
                        <span className="font-medium text-sm">{matFile.name}</span>
                        <span className="text-xs text-gray-400">({(matFile.size / 1024 / 1024).toFixed(1)} MB)</span>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-indigo-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">Click to select a file (PPT, PDF, DOC, images, etc.)</p>
                        <p className="text-xs text-gray-400 mt-1">Max 25MB</p>
                      </>
                    )}
                  </div>
                  <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => setMatFile(e.target.files?.[0] || null)} accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.zip" />
                </div>
                <p className="text-xs text-gray-400">💡 AI will generate study notes from your title and description. The more detail you provide, the better the notes.</p>
                <button type="submit" disabled={isUploading || !matFile || !matTitle.trim()} className="btn-primary text-sm px-5 py-2.5 disabled:opacity-60 flex items-center gap-2">{isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}{isUploading ? "Uploading..." : "Upload"}</button>
              </form>
            )}

            {materials.length === 0 ? (
              <div className="card p-8 text-center"><Upload className="w-10 h-10 text-gray-300 mx-auto mb-2" /><p className="text-gray-400 text-sm">No materials uploaded yet.</p></div>
            ) : materials.map((m) => (
              <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2"><FileText className="w-4 h-4 text-indigo-500 shrink-0" />{m.title}</h3>
                    {m.description && <p className="text-gray-500 text-sm mt-1">{m.description}</p>}
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      <span className="font-mono bg-gray-100 px-2 py-0.5 rounded">{m.fileType.split("/").pop()?.toUpperCase()}</span>
                      <span>{(m.fileSize / 1024).toFixed(0)} KB</span>
                      <span>{new Date(m.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <a href={m.filePath} download={m.fileName} className="p-1.5 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-lg" title="Download"><Download className="w-4 h-4" /></a>
                    <button onClick={() => deleteMaterial(m.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg" title="Delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>

                {/* AI Notes section */}
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => generateNotes(m.id)}
                      disabled={m.aiNotesStatus === "generating"}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 disabled:opacity-50 bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:shadow-md transition-all"
                    >
                      {m.aiNotesStatus === "generating" ? (<><Loader2 className="w-3.5 h-3.5 animate-spin" />Generating...</>) : (<><Sparkles className="w-3.5 h-3.5" />{m.aiNotesStatus === "done" ? "Regenerate AI Notes" : "Generate AI Notes"}</>)}
                    </button>
                    {m.aiNotesStatus === "done" && (
                      <button onClick={() => setViewNotesFor(viewNotesFor === m.id ? null : m.id)} className="text-xs font-bold text-purple-500 hover:underline flex items-center gap-1">
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${viewNotesFor === m.id ? "rotate-180" : ""}`} />{viewNotesFor === m.id ? "Hide" : "View"} Notes
                      </button>
                    )}
                    {m.aiNotesStatus === "error" && <span className="text-xs text-red-500 font-medium">Generation failed</span>}
                  </div>
                  {viewNotesFor === m.id && m.aiNotesStatus === "done" && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 p-4 bg-purple-50 rounded-xl text-sm text-gray-700 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                      {m.aiNotes}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* ASSIGNMENTS TAB */}
        {tab === "assignments" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-800 flex items-center gap-2"><ClipboardList className="w-5 h-5 text-blue-500" />Assignments</h2>
              <button onClick={() => setShowAssignForm(!showAssignForm)} className="btn-primary text-sm px-4 py-2">{showAssignForm ? "Cancel" : "+ New Assignment"}</button>
            </div>

            {showAssignForm && (
              <form onSubmit={createAssignment} className="card p-6 space-y-4">
                <input type="text" value={aTitle} onChange={(e) => setATitle(e.target.value)} placeholder="Assignment title" className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none" required />
                <textarea value={aDesc} onChange={(e) => setADesc(e.target.value)} placeholder="Instructions (optional)" rows={2} className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none resize-none" />
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-sm font-bold text-gray-700 mb-1">Due Date *</label><input type="datetime-local" value={aDue} onChange={(e) => setADue(e.target.value)} className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none" required /></div>
                  <div><label className="block text-sm font-bold text-gray-700 mb-1">Max Marks</label><input type="number" value={aMarks} onChange={(e) => setAMarks(e.target.value)} placeholder="Optional" min={1} className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none" /></div>
                </div>
                <button type="submit" disabled={isCreatingA} className="btn-primary text-sm px-5 py-2 disabled:opacity-60 flex items-center gap-2">{isCreatingA ? <Loader2 className="w-4 h-4 animate-spin" /> : null}Create</button>
              </form>
            )}

            {assignments.length === 0 ? (
              <div className="card p-8 text-center"><ClipboardList className="w-10 h-10 text-gray-300 mx-auto mb-2" /><p className="text-gray-400 text-sm">No assignments created yet.</p></div>
            ) : assignments.map((a) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-bold text-gray-800">{a.title}</h3>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Due: {new Date(a.dueDate).toLocaleString()}</span>
                      {a.maxMarks && <span>Max: {a.maxMarks} marks</span>}
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" />{a.submissionCount} submitted</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => viewSubmissions(a.id)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg" title="View submissions"><ChevronDown className={`w-4 h-4 transition-transform ${viewSubsFor === a.id ? "rotate-180" : ""}`} /></button>
                    <button onClick={() => deleteAssignment(a.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                {a.description && <p className="text-gray-600 text-sm mb-2">{a.description}</p>}

                {viewSubsFor === a.id && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <h4 className="text-sm font-bold text-gray-700 mb-3">Submissions ({a.submissionCount})</h4>
                    {isLoadingSubs ? <Loader2 className="w-5 h-5 animate-spin text-purple-400 mx-auto" /> : submissions.length === 0 ? <p className="text-gray-400 text-sm">No submissions yet.</p> : (
                      <div className="space-y-3">{submissions.map((s) => {
                        let feedback: { overall?: string; strengths?: string; improvements?: string } = {};
                        try { feedback = JSON.parse(s.aiFeedback || "{}"); } catch {}
                        return (
                        <div key={s.id} className="p-3 bg-gray-50 rounded-xl">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-gray-800 text-sm">{s.studentName}</span>
                              {s.aiGradingStatus === "done" && s.aiGrade !== null && (
                                <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-bold rounded-full flex items-center gap-1">
                                  <Sparkles className="w-3 h-3" />{s.aiGrade}/{assignments.find((a) => a.id === viewSubsFor)?.maxMarks || 10}
                                </span>
                              )}
                              {s.aiGradingStatus === "error" && <span className="px-2 py-0.5 bg-red-100 text-red-600 text-xs font-bold rounded-full">Grade failed</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => gradeSubmission(s.id, viewSubsFor!)}
                                disabled={gradingId === s.id}
                                className="text-xs font-bold px-3 py-1 rounded-lg flex items-center gap-1 disabled:opacity-50 bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:shadow-md transition-all"
                              >
                                {gradingId === s.id ? (<><Loader2 className="w-3 h-3 animate-spin" />Grading...</>) : (<><Sparkles className="w-3 h-3" />{s.aiGradingStatus === "done" ? "Re-grade" : "Grade with AI"}</>)}
                              </button>
                              <span className="text-xs text-gray-400">{new Date(s.submittedAt).toLocaleString()}</span>
                            </div>
                          </div>
                          {s.textContent && <p className="text-gray-600 text-sm whitespace-pre-wrap">{s.textContent}</p>}
                          {s.linkUrl && <a href={s.linkUrl} target="_blank" rel="noopener noreferrer" className="text-purple-500 text-sm flex items-center gap-1 mt-1 hover:underline"><ExternalLink className="w-3 h-3" />{s.linkUrl}</a>}
                          {s.aiGradingStatus === "done" && feedback.overall && (
                            <div className="mt-2">
                              <button onClick={() => setExpandedFeedback(expandedFeedback === s.id ? null : s.id)} className="text-xs font-bold text-purple-500 hover:underline flex items-center gap-1">
                                <ChevronDown className={`w-3 h-3 transition-transform ${expandedFeedback === s.id ? "rotate-180" : ""}`} />
                                {expandedFeedback === s.id ? "Hide Feedback" : "View AI Feedback"}
                              </button>
                              {expandedFeedback === s.id && (
                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-2 p-3 bg-purple-50 rounded-lg text-xs space-y-1.5 overflow-hidden">
                                  <p className="text-gray-700">{feedback.overall}</p>
                                  {feedback.strengths && <p className="text-green-700"><strong>Strengths:</strong> {feedback.strengths}</p>}
                                  {feedback.improvements && <p className="text-amber-700"><strong>Improve:</strong> {feedback.improvements}</p>}
                                </motion.div>
                              )}
                            </div>
                          )}
                        </div>
                        );
                      })}</div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}

        {/* QUIZ PORTAL TAB */}
        {tab === "quiz" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <h2 className="text-lg font-extrabold text-gray-800 flex items-center gap-2"><Brain className="w-5 h-5 text-purple-500" />Quiz Portal</h2>

            {/* Generate quiz from material */}
            <div className="card p-6 space-y-4">
              <h3 className="font-bold text-gray-800 text-sm flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500" />Generate Quiz from Material</h3>
              <p className="text-gray-500 text-xs">Select a course material and AI will create a quiz based on its content and generated notes. Share the quiz with your students.</p>
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-600 mb-1">Material</label>
                  <select value={quizGenMaterialId} onChange={(e) => setQuizGenMaterialId(e.target.value)} className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none">
                    <option value="">All course materials</option>
                    {materials.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
                  </select>
                </div>
                <button onClick={generateQuizFromMaterial} disabled={quizGenLoading || materials.length === 0} className="btn-primary text-sm px-5 py-2.5 disabled:opacity-50 flex items-center gap-2 shrink-0">
                  {quizGenLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {quizGenLoading ? "Generating..." : "Generate Quiz"}
                </button>
              </div>
              {materials.length === 0 && <p className="text-amber-500 text-xs">Upload materials first to generate quizzes from their content.</p>}
            </div>

            {/* Active Live Quiz Session Banner */}
            {publishedSession && (
              <motion.div initial={{ scale: 0.98 }} animate={{ scale: 1 }} className="card p-5 ring-2 ring-green-400 bg-green-50">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                    <div>
                      <h3 className="font-bold text-green-800">Live Quiz Active: {publishedSession.title}</h3>
                      <p className="text-xs text-green-600">{publishedSession.questionCount} questions · {publishedSession.attempts.length} student{publishedSession.attempts.length !== 1 ? "s" : ""} completed</p>
                    </div>
                  </div>
                  <button onClick={endQuizSession} className="px-4 py-2 bg-red-500 text-white text-xs font-bold rounded-xl hover:bg-red-600 transition-colors flex items-center gap-1.5">
                    <X className="w-3.5 h-3.5" />End Session
                  </button>
                </div>
                {publishedSession.attempts.length > 0 && (
                  <div className="space-y-1.5 pt-3 border-t border-green-200">
                    {publishedSession.attempts.map((a, i) => (
                      <div key={i} className="flex items-center justify-between text-xs p-2 bg-white rounded-lg">
                        <span className="font-medium text-gray-700">{a.studentName}</span>
                        <span className={`font-bold px-2 py-0.5 rounded-full ${a.percentage >= 80 ? "bg-green-100 text-green-700" : a.percentage >= 50 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-600"}`}>{a.score}/{a.total} ({a.percentage}%)</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* Preview generated quiz */}
            {quizGenPreview.length > 0 && (
              <div className="card p-6">
                <h3 className="font-bold text-gray-800 text-sm mb-4 flex items-center gap-2"><Check className="w-4 h-4 text-green-500" />Quiz Preview ({quizGenPreview.length} questions)</h3>
                <p className="text-gray-500 text-xs mb-4">Review the questions below, then publish this quiz for your students. Each student can attempt it once.</p>
                <div className="space-y-3">
                  {quizGenPreview.map((q, qi) => (
                    <div key={qi} className="p-3 bg-gray-50 rounded-xl">
                      <p className="font-semibold text-gray-800 text-sm mb-1">{qi + 1}. {q.question}</p>
                      <div className="space-y-1 ml-4">
                        {q.options.map((opt, oi) => (
                          <p key={oi} className={`text-xs ${oi === q.correctIndex ? "text-green-700 font-bold" : "text-gray-500"}`}>
                            {String.fromCharCode(65 + oi)}. {opt} {oi === q.correctIndex && "✓"}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-3">
                  <button
                    onClick={publishQuiz}
                    disabled={isPublishing || !!publishedSession}
                    className="btn-primary text-sm px-6 py-2.5 disabled:opacity-50 flex items-center gap-2"
                  >
                    {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    {isPublishing ? "Publishing..." : publishedSession ? "Session Already Active" : "Publish Live Quiz to Students"}
                  </button>
                  {publishedSession && <p className="text-xs text-amber-500">End the current session first to publish a new quiz.</p>}
                </div>
              </div>
            )}

            {/* Quiz Results */}
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 text-sm mb-4 flex items-center gap-2"><ClipboardList className="w-4 h-4 text-blue-500" />Student Quiz Results</h3>
              {quizResults.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">No quiz results yet. Students need to take quizzes first.</p>
              ) : (
                <div className="space-y-2">
                  {quizResults.map((r) => (
                    <div key={r.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{r.studentName}</p>
                        <p className="text-xs text-gray-400">{r.topic || "General Quiz"} — {new Date(r.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-gray-700">{r.score}/{r.total}</span>
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${
                          r.percentage >= 80 ? "bg-green-100 text-green-700" : r.percentage >= 50 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-600"
                        }`}>{r.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PROGRESS TAB */}
        {tab === "progress" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-800 flex items-center gap-2"><BarChart3 className="w-5 h-5 text-green-500" />Student Progress Board</h2>
              <button onClick={fetchProgress} disabled={isLoadingProgress} className="btn-secondary text-sm px-4 py-2 flex items-center gap-2">{isLoadingProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : null}Refresh</button>
            </div>

            {isLoadingProgress && !progressData ? (
              <div className="card p-12 text-center"><Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto" /></div>
            ) : !progressData || progressData.students.length === 0 ? (
              <div className="card p-8 text-center">
                <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 font-medium">No progress data yet</p>
                <p className="text-gray-400 text-sm mt-1">Grade assignments and have students take quizzes to see progress.</p>
              </div>
            ) : (
              <>
                {/* Class stats */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="card p-5 text-center">
                    <p className="text-3xl font-extrabold text-purple-600">{progressData.totalStudents}</p>
                    <p className="text-xs text-gray-500 mt-1">Students</p>
                  </div>
                  <div className="card p-5 text-center">
                    <p className="text-3xl font-extrabold text-green-600">{progressData.classAverage}%</p>
                    <p className="text-xs text-gray-500 mt-1">Class Average</p>
                  </div>
                  <div className="card p-5 text-center">
                    <p className="text-3xl font-extrabold text-amber-600">{progressData.students.reduce((a, s) => a + s.totalQuizzes, 0)}</p>
                    <p className="text-xs text-gray-500 mt-1">Total Quizzes</p>
                  </div>
                </div>

                {/* Leaderboard */}
                <div className="card p-6">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Trophy className="w-5 h-5 text-yellow-500" />Leaderboard</h3>
                  <div className="space-y-3">
                    {progressData.students.map((s, i) => (
                      <motion.div key={s.studentId} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                        className={`flex items-center gap-3 p-3 rounded-xl ${i === 0 ? "bg-yellow-50 ring-1 ring-yellow-200" : "bg-gray-50"}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                          i === 0 ? "bg-yellow-400 text-white" : i === 1 ? "bg-gray-400 text-white" : i === 2 ? "bg-amber-600 text-white" : "bg-gray-200 text-gray-600"
                        }`}>{i + 1}</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800">{s.studentName}</p>
                          <p className="text-xs text-gray-400">{s.totalQuizzes} quizzes · {s.totalAssignments} assignments</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg font-extrabold text-gray-800">{s.overallAverage}%</p>
                          <div className="flex items-center gap-1 text-[10px] text-gray-400">
                            <span>Q:{s.quizAverage}%</span>
                            <span>A:{s.assignmentAverage}%</span>
                          </div>
                        </div>
                        <div className="w-20 bg-gray-200 rounded-full h-2 shrink-0">
                          <div className={`h-2 rounded-full ${s.overallAverage >= 80 ? "bg-green-500" : s.overallAverage >= 50 ? "bg-yellow-500" : "bg-red-500"}`} style={{ width: `${s.overallAverage}%` }} />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Per-student detail */}
                {progressData.students.map((s) => (
                  <div key={s.studentId} className="card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-gray-800">{s.studentName}</h4>
                      <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                        s.overallAverage >= 80 ? "bg-green-100 text-green-700" : s.overallAverage >= 50 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-600"
                      }`}>{s.overallAverage}% avg</span>
                    </div>
                    {(s.quizzes.length > 0 || s.assignments.length > 0) && (
                      <div className="space-y-1.5">
                        {s.quizzes.map((q, qi) => (
                          <div key={`q-${qi}`} className="flex items-center justify-between text-xs p-2 bg-purple-50 rounded-lg">
                            <span className="text-purple-700 font-medium flex items-center gap-1"><Brain className="w-3 h-3" />{q.topic || "Quiz"}</span>
                            <span className="font-bold">{q.score}/{q.total} ({q.percentage}%)</span>
                          </div>
                        ))}
                        {s.assignments.map((a, ai) => (
                          <div key={`a-${ai}`} className="flex items-center justify-between text-xs p-2 bg-blue-50 rounded-lg">
                            <span className="text-blue-700 font-medium flex items-center gap-1"><ClipboardList className="w-3 h-3" />{a.title}</span>
                            <span className="font-bold">{a.grade}/{a.maxMarks} ({a.percentage}%)</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* ATTENDANCE TAB */}
        {tab === "attendance" && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Active session banner */}
            {activeSession && (
              <motion.div initial={{ scale: 0.98 }} animate={{ scale: 1 }} className="card p-6 ring-2 ring-green-400">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1"><div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse" /><span className="text-sm font-bold text-green-600">Attendance Active</span></div>
                    <p className="text-gray-600 text-sm">{activeSession.recordCount} students marked so far</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-extrabold font-mono text-green-600">{formatCountdown(activeSession.remainingSeconds)}</p>
                    <p className="text-xs text-gray-400">remaining</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Open attendance controls */}
            <div className="card p-6">
              <h2 className="text-lg font-extrabold text-gray-800 flex items-center gap-2 mb-4"><Timer className="w-5 h-5 text-orange-500" />Open Attendance</h2>
              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Duration (minutes)</label>
                  <div className="flex gap-2">
                    {[1, 3, 5, 10].map((m) => (
                      <button key={m} onClick={() => setAttDuration(m)} className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${attDuration === m ? "bg-purple-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>{m} min</button>
                    ))}
                  </div>
                </div>
                <button onClick={openAttendance} disabled={isOpening || !!activeSession} className="btn-primary px-6 py-3 disabled:opacity-50 flex items-center gap-2">
                  {isOpening ? <Loader2 className="w-5 h-5 animate-spin" /> : <Timer className="w-5 h-5" />}
                  {activeSession ? "Session Active" : "Open Now"}
                </button>
              </div>
              {activeSession && <p className="text-xs text-amber-500 mt-2 flex items-center gap-1"><AlertCircle className="w-3 h-3" />Close the active session before opening a new one.</p>}
            </div>

            {/* Session history */}
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-4">Session History</h3>
              {pastSessions.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-4">No past sessions yet. Open attendance to create one.</p>
              ) : (
                <div className="space-y-2 mb-4">
                  {pastSessions.map((s) => (
                    <motion.button
                      key={s.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      onClick={() => loadSessionDetail(s.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all hover:bg-purple-50 ${selectedSessionId === s.id ? "bg-purple-50 ring-1 ring-purple-300" : "bg-gray-50"}`}
                    >
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">{s.title}</p>
                        <p className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-bold rounded-full">{s.summary.present}/{s.summary.total}</span>
                        <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform ${selectedSessionId === s.id ? "rotate-90" : ""}`} />
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}

              {isLoadingPast && (
                <div className="pt-4 border-t border-gray-100 text-center">
                  <Loader2 className="w-5 h-5 animate-spin text-purple-400 mx-auto" />
                </div>
              )}

              {selectedSessionId && sessionDetail && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-bold text-gray-800">{sessionDetail.session.title}</h4>
                      <p className="text-xs text-gray-400">{new Date(sessionDetail.session.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">{sessionDetail.summary.present} present</span>
                      <span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-bold rounded-full">{sessionDetail.summary.absent} absent</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {sessionDetail.students.map((s) => (
                      <div key={s.id} className="flex items-center gap-3 p-2 rounded-lg">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${s.present ? "bg-green-500" : "bg-red-400"}`}>{s.present ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}</div>
                        <div className="flex-1"><p className="text-sm font-medium text-gray-800">{s.name}</p><p className="text-xs text-gray-400">{s.email}</p></div>
                        {s.present && s.markedAt && <span className="text-xs text-gray-400">{new Date(s.markedAt).toLocaleTimeString()}</span>}
                      </div>
                    ))}
                  </div>
                  <button onClick={() => { setSelectedSessionId(null); setSessionDetail(null); }} className="mt-3 text-sm text-purple-500 hover:underline">Close details</button>
                </motion.div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
