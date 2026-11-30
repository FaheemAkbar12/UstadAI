"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap,
  Plus,
  Video,
  Users,
  Calendar,
  Clock,
  FileText,
  TrendingUp,
  LogOut,
  BookOpen,
  Loader2,
  Copy,
  Check,
  Trash2,
  Edit3,
  X,
  ChevronDown,
  Hash,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const stagger = {
  animate: { transition: { staggerChildren: 0.08 } },
};

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
};

const SUBJECTS = [
  "Mathematics",
  "Science",
  "Computer Science",
  "Languages",
  "History",
  "Arts",
  "Business",
  "Other",
];

const COVER_COLORS = [
  "from-purple-500 to-pink-500",
  "from-blue-500 to-cyan-500",
  "from-green-500 to-emerald-500",
  "from-orange-500 to-yellow-500",
  "from-red-500 to-rose-500",
  "from-indigo-500 to-violet-500",
  "from-teal-500 to-green-500",
  "from-pink-500 to-orange-400",
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface Course {
  id: string;
  title: string;
  description: string;
  subject: string;
  coverColor: string;
  schedule: { days: string[]; time: string };
  maxCapacity?: number;
  syllabus?: string;
  joinCode: string;
  enrolledCount: number;
  createdAt: string;
}

interface CourseFormData {
  title: string;
  description: string;
  subject: string;
  coverColor: string;
  scheduleDays: string[];
  scheduleTime: string;
  maxCapacity: string;
  syllabus: string;
}

const emptyForm: CourseFormData = {
  title: "",
  description: "",
  subject: "Mathematics",
  coverColor: COVER_COLORS[0],
  scheduleDays: [],
  scheduleTime: "",
  maxCapacity: "",
  syllabus: "",
};

export default function TeacherDashboard() {
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [form, setForm] = useState<CourseFormData>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [startCourseId, setStartCourseId] = useState<string>("");
  const [showCourseMenu, setShowCourseMenu] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
  }, [isAuthenticated, router]);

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
    fetchCourses();
  }, [fetchCourses]);

  // Auto-dismiss success message
  useEffect(() => {
    if (successMsg) {
      const t = setTimeout(() => setSuccessMsg(""), 4000);
      return () => clearTimeout(t);
    }
  }, [successMsg]);

  const openCreateModal = () => {
    setForm(emptyForm);
    setEditingCourseId(null);
    setShowModal(true);
    setError("");
  };

  const openEditModal = (course: Course) => {
    setForm({
      title: course.title,
      description: course.description,
      subject: course.subject,
      coverColor: course.coverColor,
      scheduleDays: course.schedule?.days || [],
      scheduleTime: course.schedule?.time || "",
      maxCapacity: course.maxCapacity?.toString() || "",
      syllabus: course.syllabus || "",
    });
    setEditingCourseId(course.id);
    setShowModal(true);
    setError("");
  };

  const handleSubmitCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.subject) {
      setError("Title and subject are required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      subject: form.subject,
      coverColor: form.coverColor,
      schedule: { days: form.scheduleDays, time: form.scheduleTime },
      maxCapacity: form.maxCapacity ? parseInt(form.maxCapacity) : undefined,
      syllabus: form.syllabus.trim(),
    };

    try {
      const isEdit = !!editingCourseId;
      const url = isEdit ? `/api/courses/${editingCourseId}` : "/api/courses";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setIsSubmitting(false);
        return;
      }

      setShowModal(false);
      if (isEdit) {
        setSuccessMsg("Course updated successfully!");
      } else {
        setSuccessMsg(`Course created! Join code: ${data.course.joinCode}`);
      }
      fetchCourses();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!confirm("Are you sure? This will archive the course.")) return;
    setDeletingId(courseId);
    try {
      const res = await fetch(`/api/courses/${courseId}`, { method: "DELETE" });
      if (res.ok) {
        setSuccessMsg("Course archived");
        fetchCourses();
      }
    } catch {
      // Silently fail
    } finally {
      setDeletingId(null);
    }
  };

  const copyJoinCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleStartClass = async () => {
    setIsStarting(true);
    try {
      const body: Record<string, string> = {
        title: startCourseId
          ? `${courses.find((c) => c.id === startCourseId)?.title || "Live Class"}`
          : `${user?.name}'s Live Class`,
      };
      if (startCourseId) body.courseId = startCourseId;

      const res = await fetch("/api/classroom/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to start class");
        setIsStarting(false);
        return;
      }
      router.push(`/classroom/${data.classroom.id}`);
    } catch {
      setError("Network error. Please try again.");
      setIsStarting(false);
    }
  };

  const toggleDay = (day: string) => {
    setForm((prev) => ({
      ...prev,
      scheduleDays: prev.scheduleDays.includes(day)
        ? prev.scheduleDays.filter((d) => d !== day)
        : [...prev.scheduleDays, day],
    }));
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-purple-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-extrabold text-gradient-primary">Ustaad AI</span>
            </Link>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-orange-400 flex items-center justify-center text-white font-bold">
                  {user.name.charAt(0)}
                </div>
                <div className="hidden sm:block">
                  <p className="font-semibold text-gray-800">{user.name}</p>
                  <p className="text-xs text-gray-500">Teacher</p>
                </div>
              </div>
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
        {/* Welcome */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-extrabold text-gray-800 mb-2">
            Welcome back, {user.name.split(" ")[0]}!
          </h1>
          <p className="text-gray-600">Ready to inspire your students today?</p>
        </motion.div>

        {/* Stats */}
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
          variants={stagger}
          initial="initial"
          animate="animate"
        >
          {[
            { icon: BookOpen, label: "My Courses", value: courses.length.toString(), color: "from-purple-500 to-pink-500" },
            { icon: Users, label: "Total Enrolled", value: courses.reduce((s, c) => s + c.enrolledCount, 0).toString(), color: "from-blue-500 to-cyan-500" },
            { icon: Video, label: "Live Sessions", value: "0", color: "from-orange-500 to-yellow-500" },
            { icon: TrendingUp, label: "Avg. Attendance", value: "—", color: "from-green-500 to-emerald-500" },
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

        {/* Quick Actions */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <div className="flex flex-wrap gap-4 items-center">
            <button onClick={openCreateModal} className="btn-primary flex items-center gap-2 px-6 py-3">
              <Plus className="w-5 h-5" />
              Create Course
            </button>

            <div className="relative">
              <button
                onClick={handleStartClass}
                disabled={isStarting}
                className="btn-secondary flex items-center gap-2 px-6 py-3 disabled:opacity-60"
              >
                {isStarting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Video className="w-5 h-5" />}
                {isStarting ? "Starting..." : "Start Live Class"}
              </button>
              {courses.length > 0 && (
                <button
                  onClick={() => setShowCourseMenu(!showCourseMenu)}
                  className="absolute right-0 top-0 h-full px-2 border-l-2 border-purple-300 rounded-r-xl hover:bg-purple-50 transition-colors"
                >
                  <ChevronDown className={`w-4 h-4 text-purple-600 transition-transform ${showCourseMenu ? "rotate-180" : ""}`} />
                </button>
              )}
              <AnimatePresence>
                {showCourseMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute top-full left-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden"
                  >
                    <button
                      onClick={() => { setStartCourseId(""); setShowCourseMenu(false); }}
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 text-sm font-medium ${!startCourseId ? "text-purple-600 bg-purple-50" : "text-gray-700"}`}
                    >
                      Ad-hoc class (no course)
                    </button>
                    {courses.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => { setStartCourseId(c.id); setShowCourseMenu(false); }}
                        className={`w-full text-left px-4 py-3 hover:bg-gray-50 text-sm border-t border-gray-100 ${startCourseId === c.id ? "text-purple-600 bg-purple-50 font-medium" : "text-gray-700"}`}
                      >
                        {c.title}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {startCourseId && (
              <span className="text-sm text-purple-600 font-medium bg-purple-50 px-3 py-1 rounded-full">
                For: {courses.find((c) => c.id === startCourseId)?.title}
              </span>
            )}
            {error && <span className="text-red-500 text-sm">{error}</span>}
            {successMsg && (
              <span className="text-green-600 text-sm font-semibold bg-green-50 px-3 py-1 rounded-full">{successMsg}</span>
            )}
          </div>
        </motion.div>

        {/* My Courses */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">My Courses</h2>
            <button onClick={openCreateModal} className="text-purple-600 text-sm font-semibold hover:underline flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add Course
            </button>
          </div>

          {isLoadingCourses ? (
            <div className="card p-12 text-center">
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto" />
            </div>
          ) : courses.length === 0 ? (
            <div className="card p-12 text-center">
              <BookOpen className="w-14 h-14 text-gray-300 mx-auto mb-3" />
              <h3 className="font-bold text-gray-600 mb-1">No courses yet</h3>
              <p className="text-sm text-gray-400 mb-4">Create your first course to get started.</p>
              <button onClick={openCreateModal} className="btn-primary text-sm px-5 py-2">
                <Plus className="w-4 h-4 inline mr-1" /> Create Course
              </button>
            </div>
          ) : (
            <motion.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" variants={stagger} initial="initial" animate="animate">
              {courses.map((course) => (
                <motion.div key={course.id} variants={fadeInUp} className="card card-hover overflow-hidden group">
                  {/* Color bar */}
                  <div className={`h-3 bg-gradient-to-r ${course.coverColor}`} />
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                          {course.subject}
                        </span>
                        <h3 className="font-extrabold text-gray-800 text-lg mt-2 leading-tight">
                          {course.title}
                        </h3>
                      </div>
                    </div>

                    {course.description && (
                      <p className="text-gray-500 text-sm mb-3 line-clamp-2">{course.description}</p>
                    )}

                    {course.schedule?.days?.length > 0 && (
                      <div className="flex items-center gap-1.5 mb-2 text-xs text-gray-500">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{course.schedule.days.join(", ")}</span>
                        {course.schedule.time && <span className="ml-1">{course.schedule.time}</span>}
                      </div>
                    )}

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Users className="w-3.5 h-3.5" />
                        <span>
                          {course.enrolledCount}{course.maxCapacity ? `/${course.maxCapacity}` : ""} enrolled
                        </span>
                      </div>
                      <button
                        onClick={() => copyJoinCode(course.joinCode)}
                        className="flex items-center gap-1 text-xs font-bold text-purple-600 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg transition-colors"
                        title="Copy join code"
                      >
                        <Hash className="w-3.5 h-3.5" />
                        {course.joinCode}
                        {copiedCode === course.joinCode ? (
                          <Check className="w-3.5 h-3.5 text-green-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gray-100">
                      <button
                        onClick={() => router.push(`/teacher/courses/${course.id}`)}
                        className="flex-1 text-center text-sm font-semibold text-purple-600 hover:bg-purple-50 py-2 rounded-lg transition-colors"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => openEditModal(course)}
                        className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCourse(course.id)}
                        disabled={deletingId === course.id}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        title="Archive"
                      >
                        {deletingId === course.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>

        {/* Recent Notes & Top Students */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Recent Lecture Notes</h2>
            <div className="card p-8 text-center">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="font-bold text-gray-600 mb-1">No lecture notes yet</h3>
              <p className="text-sm text-gray-400">AI notes will appear here after your classes.</p>
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">Top Students</h2>
            <div className="card p-6 text-center">
              <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-400">No student data available yet.</p>
            </div>
          </div>
        </div>
      </main>

      {/* Create / Edit Course Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowModal(false)}
          >
            <motion.div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-xl font-extrabold text-gray-800">
                  {editingCourseId ? "Edit Course" : "Create New Course"}
                </h2>
                <button onClick={() => setShowModal(false)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitCourse} className="p-6 space-y-5">
                {error && (
                  <div className="p-3 bg-red-50 text-red-600 text-sm font-medium rounded-xl">{error}</div>
                )}

                {/* Title */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Course Title *</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g., Introduction to Machine Learning"
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Brief overview of what students will learn..."
                    rows={3}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none resize-none"
                  />
                </div>

                {/* Subject + Capacity row */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Subject *</label>
                    <select
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none bg-white"
                    >
                      {SUBJECTS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Max Capacity</label>
                    <input
                      type="number"
                      value={form.maxCapacity}
                      onChange={(e) => setForm({ ...form, maxCapacity: e.target.value })}
                      placeholder="Unlimited"
                      min={1}
                      className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Cover Color */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Cover Color</label>
                  <div className="flex flex-wrap gap-2">
                    {COVER_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setForm({ ...form, coverColor: color })}
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} transition-all ${
                          form.coverColor === color ? "ring-3 ring-purple-400 ring-offset-2 scale-110" : "hover:scale-105"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Schedule */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Schedule</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {DAYS.map((day) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          form.scheduleDays.includes(day)
                            ? "bg-purple-500 text-white"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={form.scheduleTime}
                    onChange={(e) => setForm({ ...form, scheduleTime: e.target.value })}
                    placeholder="e.g., 10:00 AM - 11:30 AM"
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none"
                  />
                </div>

                {/* Syllabus */}
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Syllabus / Outline</label>
                  <textarea
                    value={form.syllabus}
                    onChange={(e) => setForm({ ...form, syllabus: e.target.value })}
                    placeholder="Week 1: Introduction&#10;Week 2: Fundamentals&#10;..."
                    rows={4}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:border-purple-500 focus:outline-none resize-none"
                  />
                </div>

                {/* Submit */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 btn-secondary py-3 text-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 btn-primary py-3 text-center disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                    {editingCourseId ? "Save Changes" : "Create Course"}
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
