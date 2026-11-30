"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap,
  Video,
  Clock,
  FileText,
  BookOpen,
  LogOut,
  Bot,
  Calendar,
  Award,
  Bell,
  X,
  Users,
  Hash,
  Loader2,
  Check,
  ChevronRight,
  Send,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const stagger = {
  animate: { transition: { staggerChildren: 0.08 } },
};

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

interface Course {
  id: string;
  title: string;
  description: string;
  subject: string;
  coverColor: string;
  schedule: { days: string[]; time: string };
  teacherName: string;
  enrolledCount: number;
  maxCapacity?: number;
  createdAt: string;
}

interface ActiveClassroom {
  id: string;
  title: string;
  teacherName: string;
  courseId: string | null;
  startedAt: string;
}

export default function StudentDashboard() {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuth();
  const [activeClass, setActiveClass] = useState<ActiveClassroom | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);

  // AI Chat
  const [showAIChat, setShowAIChat] = useState(false);
  const [aiMessages, setAiMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  // Enrollment
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState("");
  const [enrollSuccess, setEnrollSuccess] = useState("");

  // Low-bandwidth mode
  const [lowBandwidth, setLowBandwidth] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("ustaad_ai_low_bandwidth");
    if (saved === "true") setLowBandwidth(true);
  }, []);
  const toggleLowBandwidth = () => {
    setLowBandwidth((prev) => {
      const next = !prev;
      localStorage.setItem("ustaad_ai_low_bandwidth", String(next));
      return next;
    });
  };

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
  }, [isAuthenticated, router]);

  // Poll for active classes
  const checkActiveClass = useCallback(async () => {
    try {
      const res = await fetch("/api/classroom/active", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.active && data.classroom) {
          setActiveClass(data.classroom);
        } else {
          setActiveClass(null);
          setDismissed(false);
        }
      }
    } catch {
      // Silently fail
    }
  }, []);

  useEffect(() => {
    // First check deferred to a macrotask so setState is not called
    // synchronously inside the effect (react-hooks/set-state-in-effect).
    const initial = setTimeout(checkActiveClass, 0);
    const pollInterval = lowBandwidth ? 30000 : 5000;
    const interval = setInterval(checkActiveClass, pollInterval);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [checkActiveClass, lowBandwidth]);

  // Fetch enrolled courses
  const fetchCourses = useCallback(async () => {
    try {
      const res = await fetch("/api/courses", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCourses(data.courses);
      }
    } catch {
      // Silently fail
    } finally {
      setIsLoadingCourses(false);
    }
  }, []);

  useEffect(() => {
    // Deferred to a macrotask so setState is not called synchronously
    // inside the effect (react-hooks/set-state-in-effect).
    const initial = setTimeout(fetchCourses, 0);
    return () => clearTimeout(initial);
  }, [fetchCourses]);

  // Auto-dismiss success
  useEffect(() => {
    if (enrollSuccess) {
      const t = setTimeout(() => setEnrollSuccess(""), 4000);
      return () => clearTimeout(t);
    }
  }, [enrollSuccess]);

  // AI Chat send handler
  const sendAiMessage = async () => {
    const text = aiInput.trim();
    if (!text || aiLoading) return;

    setAiError("");
    const userMsg = { role: "user" as const, content: text };
    const newMessages = [...aiMessages, userMsg];
    setAiMessages(newMessages);
    setAiInput("");
    setAiLoading(true);

    try {
      const systemPrompt = `You are an AI teaching assistant on Ustaad AI. Help students understand their course material by answering questions clearly and concisely. Keep responses brief (2-4 sentences) and educational. You can help with: explaining concepts, summarizing topics, generating practice questions, and study tips. If the question is off-topic or unsafe, gently redirect to learning.`;

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: systemPrompt },
            ...newMessages,
          ],
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "AI service unavailable" }));
        setAiError(data.error || "Failed to reach AI assistant");
        return;
      }

      const data = await res.json();
      setAiMessages([...newMessages, { role: "assistant" as const, content: data.reply }]);
    } catch {
      setAiError("Network error. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;

    setIsEnrolling(true);
    setEnrollError("");

    try {
      const res = await fetch("/api/courses/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joinCode: joinCode.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setEnrollError(data.error || "Failed to enroll");
        setIsEnrolling(false);
        return;
      }

      setEnrollSuccess(`Enrolled in "${data.enrollment.courseTitle}"!`);
      setJoinCode("");
      setShowEnrollModal(false);
      setIsEnrolling(false);
      fetchCourses();
    } catch {
      setEnrollError("Network error. Please try again.");
      setIsEnrolling(false);
    }
  };

  if (!user) return null;

  return (
    <div className={`min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 ${lowBandwidth ? "low-bandwidth" : ""}`}>
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-blue-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-extrabold text-gradient-primary">Ustaad AI</span>
            </Link>
            <div className="flex items-center gap-4">
              {/* Always-visible join option — survives banner dismissal */}
              {activeClass && (
                <button
                  onClick={() => router.push(`/classroom/${activeClass.id}`)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white text-sm font-bold rounded-xl hover:bg-green-600 transition-colors shadow-lg shadow-green-500/25"
                  title={`Join "${activeClass.title}" by ${activeClass.teacherName}`}
                >
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                  LIVE
                  <Video className="w-4 h-4" />
                </button>
              )}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                  {user.name.charAt(0)}
                </div>
                <div className="hidden sm:block">
                  <p className="font-semibold text-gray-800">{user.name}</p>
                  <p className="text-xs text-gray-500">Student</p>
                </div>
              </div>
              {/* Low-bandwidth toggle */}
              <button
                onClick={toggleLowBandwidth}
                title={lowBandwidth ? "Switch to normal mode" : "Switch to low-bandwidth mode"}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  lowBandwidth
                    ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${lowBandwidth ? "bg-amber-500" : "bg-gray-400"}`} />
                {lowBandwidth ? "Low BW" : "Full"}
              </button>
              <button
                onClick={() => { logout(); router.push("/"); }}
                className="p-2 text-gray-500 hover:text-red-500 transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Live Class Notification */}
        <AnimatePresence>
          {activeClass && !dismissed && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.98 }}
              className="mb-6 p-4 bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 rounded-2xl text-white shadow-lg shadow-green-500/25 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                  <Bell className="w-7 h-7 text-white animate-bounce" />
                </div>
                <div>
                  <p className="font-bold text-lg flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-white rounded-full animate-pulse" />
                    Class is Live Now!
                  </p>
                  <p className="text-white/85 text-sm">
                    <span className="font-semibold">{activeClass.teacherName}</span> started{" "}
                    <span className="font-semibold">&ldquo;{activeClass.title}&rdquo;</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => router.push(`/classroom/${activeClass.id}`)}
                  className="px-5 py-2 bg-white text-green-600 font-bold rounded-xl hover:bg-white/90 transition-colors text-sm"
                >
                  Join Now
                </button>
                <button
                  onClick={() => setDismissed(true)}
                  className="p-1.5 text-white/70 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Welcome + Enroll */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl font-extrabold text-gray-800 mb-2">
              Hey, {user.name.split(" ")[0]}!
            </h1>
            <p className="text-gray-600">Ready to learn something new today?</p>
          </div>
          <div className="flex items-center gap-3">
            {enrollSuccess && (
              <span className="text-green-600 text-sm font-semibold bg-green-50 px-3 py-1.5 rounded-full flex items-center gap-1">
                <Check className="w-4 h-4" /> {enrollSuccess}
              </span>
            )}
            <button
              onClick={() => { setShowEnrollModal(true); setEnrollError(""); }}
              className="btn-primary flex items-center gap-2 px-5 py-3 text-sm"
            >
              <Hash className="w-4 h-4" />
              Enroll in Course
            </button>
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
          variants={stagger}
          initial="initial"
          animate="animate"
        >
          {[
            { icon: BookOpen, label: "Enrolled Courses", value: courses.length.toString(), color: "from-purple-500 to-pink-500" },
            { icon: Clock, label: "Learning Hours", value: "0", color: "from-blue-500 to-cyan-500" },
            { icon: FileText, label: "AI Notes Saved", value: "0", color: "from-orange-500 to-yellow-500" },
            { icon: Award, label: "Achievements", value: "0", color: "from-green-500 to-emerald-500" },
          ].map((stat) => (
            <motion.div key={stat.label} variants={fadeInUp} className="card p-5">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
                  <p className="text-sm text-gray-500">{stat.label}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* My Courses */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">My Courses</h2>

          {isLoadingCourses ? (
            <div className="card p-12 text-center">
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
            </div>
          ) : courses.length === 0 ? (
            <div className="card p-12 text-center">
              <BookOpen className="w-14 h-14 text-gray-300 mx-auto mb-3" />
              <h3 className="font-bold text-gray-600 mb-1">No courses yet</h3>
              <p className="text-sm text-gray-400 mb-4">
                Ask your teacher for a join code to enroll in a course.
              </p>
              <button
                onClick={() => setShowEnrollModal(true)}
                className="btn-primary text-sm px-5 py-2 inline-flex items-center gap-2"
              >
                <Hash className="w-4 h-4" /> Enroll Now
              </button>
            </div>
          ) : (
            <motion.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" variants={stagger} initial="initial" animate="animate">
              {courses.map((course) => (
                <Link key={course.id} href={`/student/courses/${course.id}`} className="block">
                  <motion.div variants={fadeInUp} className="card card-hover overflow-hidden cursor-pointer">
                    <div className={`h-3 bg-gradient-to-r ${course.coverColor}`} />
                    <div className="p-5">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                        {course.subject}
                      </span>
                      <h3 className="font-extrabold text-gray-800 text-lg mt-2 leading-tight">{course.title}</h3>
                      {course.description && (
                        <p className="text-gray-500 text-sm mt-1 line-clamp-2">{course.description}</p>
                      )}
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-gray-500">
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span>{course.teacherName}</span>
                        </div>
                        {course.schedule?.days?.length > 0 && (
                          <div className="flex items-center gap-1.5 text-xs text-gray-500">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            <span>{course.schedule.days.join(", ")}{course.schedule.time ? ` at ${course.schedule.time}` : ""}</span>
                          </div>
                        )}
                      </div>
                      {activeClass && activeClass.courseId === course.id && (
                        <button
                          onClick={(e) => { e.preventDefault(); router.push(`/classroom/${activeClass.id}`); }}
                          className="mt-4 w-full btn-primary text-sm py-2 flex items-center justify-center gap-2"
                        >
                          <Video className="w-4 h-4" /> Join Live Class
                        </button>
                      )}
                      <div className="mt-3 flex items-center gap-1 text-xs text-purple-500 font-semibold">
                        Open course <ChevronRight className="w-3 h-3" />
                      </div>
                    </div>
                  </motion.div>
                </Link>
              ))}
            </motion.div>
          )}
        </div>

        {/* AI Assistant + Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {/* AI Assistant */}
            <motion.div
              className="p-4 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-2xl text-white"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <Bot className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <p className="font-bold text-lg">AI Study Assistant</p>
                    <p className="text-white/80 text-sm">Ask questions, get summaries, or quiz yourself</p>
                  </div>
                </div>
                <button
                  onClick={() => { setShowAIChat(true); setAiError(""); }}
                  className="px-6 py-2 bg-white text-purple-600 font-bold rounded-xl hover:bg-white/90 transition-colors"
                >
                  Ask AI
                </button>
              </div>
            </motion.div>
          </div>

          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">AI Lecture Notes</h2>
            <div className="card p-6 text-center">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <h3 className="font-bold text-gray-600 mb-1">No notes yet</h3>
              <p className="text-sm text-gray-400">AI lecture notes will appear here after classes.</p>
            </div>
          </div>
        </div>
      </main>

      {/* AI Chat Modal */}
      <AnimatePresence>
        {showAIChat && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAIChat(false)}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[80vh]"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Chat Header */}
              <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-t-2xl">
                <div className="flex items-center gap-3 text-white">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <Bot className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold">AI Study Assistant</p>
                    <p className="text-white/70 text-xs">Ask anything about your courses</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAIChat(false)}
                  className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-[250px]">
                {aiMessages.length === 0 && !aiError && (
                  <div className="text-center py-8">
                    <Sparkles className="w-10 h-10 text-purple-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">Ask me anything!</p>
                    <p className="text-gray-400 text-sm mt-1">Try: &ldquo;Explain photosynthesis&rdquo; or &ldquo;Quiz me on math&rdquo;</p>
                    <div className="flex flex-wrap gap-2 justify-center mt-4">
                      {["Explain photosynthesis", "Quiz me on math", "Study tips for exams"].map((q) => (
                        <button
                          key={q}
                          onClick={() => { setAiInput(q); }}
                          className="px-3 py-1.5 text-xs bg-purple-50 text-purple-600 rounded-full hover:bg-purple-100 transition-colors font-medium"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {aiMessages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-br-md"
                        : "bg-gray-100 text-gray-700 rounded-bl-md"
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))}

                {aiLoading && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 px-4 py-3 rounded-2xl rounded-bl-md">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}

                {aiError && (
                  <div className="p-3 bg-red-50 text-red-600 text-sm font-medium rounded-xl text-center">
                    {aiError}
                  </div>
                )}
              </div>

              {/* Input */}
              <div className="p-4 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendAiMessage(); } }}
                    placeholder="Ask a question..."
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none"
                    autoFocus
                    disabled={aiLoading}
                  />
                  <button
                    onClick={sendAiMessage}
                    disabled={aiLoading || !aiInput.trim()}
                    className="p-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 shrink-0"
                  >
                    {aiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Enroll Modal */}
      <AnimatePresence>
        {showEnrollModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowEnrollModal(false)}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-xl font-extrabold text-gray-800">Enroll in Course</h2>
                <button onClick={() => setShowEnrollModal(false)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleEnroll} className="p-6 space-y-4">
                {enrollError && (
                  <div className="p-3 bg-red-50 text-red-600 text-sm font-medium rounded-xl">{enrollError}</div>
                )}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Join Code</label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="e.g., A3K7M2"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-center text-2xl font-mono font-bold tracking-[0.3em] focus:border-purple-500 focus:outline-none uppercase"
                    maxLength={6}
                    autoFocus
                    required
                  />
                  <p className="text-xs text-gray-400 mt-2">Ask your teacher for the 6-character join code.</p>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowEnrollModal(false)} className="flex-1 btn-secondary py-3 text-center">
                    Cancel
                  </button>
                  <button type="submit" disabled={isEnrolling || joinCode.length < 6} className="flex-1 btn-primary py-3 text-center disabled:opacity-60 flex items-center justify-center gap-2">
                    {isEnrolling ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                    Enroll
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
