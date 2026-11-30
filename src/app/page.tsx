"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  GraduationCap,
  Video,
  Bot,
  FileText,
  Users,
  Sparkles,
  ArrowRight,
  BookOpen,
  MessageCircle,
  Baby,
  Calculator,
} from "lucide-react";

const fadeInUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6 },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.15 } },
};

const features = [
  {
    icon: Video,
    title: "Live Classes",
    description: "Connect with teachers and students in real-time HD video sessions with interactive tools.",
    color: "from-purple-500 to-pink-500",
    bgColor: "bg-purple-50",
  },
  {
    icon: Bot,
    title: "AI Q&A Assistant",
    description: "Ask questions anytime and get instant answers powered by AI during live sessions.",
    color: "from-blue-500 to-cyan-500",
    bgColor: "bg-blue-50",
  },
  {
    icon: FileText,
    title: "AI Lecture Notes",
    description: "AI automatically captures and structures every word of the lecture into organized notes.",
    color: "from-orange-500 to-yellow-500",
    bgColor: "bg-orange-50",
  },
  {
    icon: Users,
    title: "Interactive Learning",
    description: "Engage with polls, quizzes, hand raising, and real-time chat during classes.",
    color: "from-green-500 to-emerald-500",
    bgColor: "bg-green-50",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 via-white to-pink-50">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <motion.div
              className="flex items-center gap-2"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-extrabold text-gradient-primary">Ustaad AI</span>
            </motion.div>
            <motion.div
              className="flex items-center gap-4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <Link
                href="/login"
                className="px-5 py-2 text-purple-600 font-semibold hover:text-purple-700 transition-colors"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className="btn-primary text-sm px-5 py-2.5"
              >
                Get Started
              </Link>
            </motion.div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center max-w-4xl mx-auto"
            variants={stagger}
            initial="initial"
            animate="animate"
          >
            <motion.div
              variants={fadeInUp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-100 text-purple-700 font-semibold text-sm mb-6"
            >
              <Sparkles className="w-4 h-4" />
              AI-Powered Learning Experience
            </motion.div>
            <motion.h1
              variants={fadeInUp}
              className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-tight mb-6"
            >
              Learn Together,{" "}
              <span className="text-gradient-primary">Smarter</span>
            </motion.h1>
            <motion.p
              variants={fadeInUp}
              className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto"
            >
              Join live classes, collaborate in real-time, and let AI capture every insight.
              Education reimagined for the modern learner.
            </motion.p>
            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/signup"
                className="btn-primary inline-flex items-center justify-center gap-2 text-lg px-8 py-4"
              >
                Start Learning Free
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/login"
                className="btn-secondary inline-flex items-center justify-center gap-2 text-lg px-8 py-4"
              >
                <Video className="w-5 h-5" />
                Try Demo Class
              </Link>
            </motion.div>
          </motion.div>

          {/* Hero Illustration */}
          <motion.div
            className="mt-16 relative"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
              <div className="bg-gradient-to-br from-purple-600 via-blue-600 to-pink-500 p-8 sm:p-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Teacher Card */}
                  <div className="bg-white/95 backdrop-blur rounded-2xl p-6 text-left">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg">
                        SC
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">Prof. Sarah Chen</p>
                        <p className="text-sm text-green-500 flex items-center gap-1">
                          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                          Live Now
                        </p>
                      </div>
                    </div>
                    <div className="bg-purple-50 rounded-xl p-4">
                      <p className="text-sm text-gray-600">Currently Teaching:</p>
                      <p className="font-bold text-purple-700">Advanced Machine Learning</p>
                    </div>
                  </div>

                  {/* AI Notes Card */}
                  <div className="bg-white/95 backdrop-blur rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <FileText className="w-5 h-5 text-orange-500" />
                      <p className="font-bold text-gray-800">AI Notes</p>
                      <span className="ml-auto px-2 py-1 bg-red-100 text-red-600 text-xs font-bold rounded-full animate-pulse">
                        REC
                      </span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <p className="font-semibold text-gray-700">Neural Networks</p>
                      <ul className="text-gray-600 space-y-1">
                        <li className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-purple-500 rounded-full" />
                          Perceptron basics
                        </li>
                        <li className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-pink-500 rounded-full" />
                          Activation functions
                        </li>
                        <li className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                          Backpropagation
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Chat Card */}
                  <div className="bg-white/95 backdrop-blur rounded-2xl p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <MessageCircle className="w-5 h-5 text-blue-500" />
                      <p className="font-bold text-gray-800">Live Chat</p>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="flex gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                          A
                        </div>
                        <div className="bg-gray-100 rounded-xl rounded-tl-none px-3 py-2">
                          <p className="text-gray-700">Can you explain backprop?</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold">
                          AI
                        </div>
                        <div className="bg-purple-50 rounded-xl rounded-tl-none px-3 py-2">
                          <p className="text-gray-700">Backprop is the algorithm for training neural nets...</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl sm:text-5xl font-extrabold mb-4">
              Everything You Need to{" "}
              <span className="text-gradient-primary">Excel</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Powerful features designed for modern education
            </p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
            variants={stagger}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
          >
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                variants={fadeInUp}
                className="card card-hover p-6 text-center"
              >
                <div
                  className={`w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center shadow-lg`}
                >
                  <feature.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-2 text-gray-800">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Kids Zone Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-yellow-50 via-orange-50 to-green-50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-10"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span className="text-5xl mb-4 block">🦊</span>
            <h2 className="text-4xl sm:text-5xl font-extrabold mb-3">
              <span className="text-gradient-primary">Kids Zone</span>
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Urdu-first learning for young children — math, reading, and storytelling
              through gamified, voice-assisted lessons. No login needed!
            </p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
            variants={stagger}
            initial="initial"
            whileInView="animate"
            viewport={{ once: true }}
          >
            {[
              { emoji: "🦊", title: "Urdu Chatbot", desc: "Talk to your friendly Urdu assistant!", color: "from-green-400 to-emerald-500" },
              { emoji: "🧮", title: "Math Games", desc: "Count, add, and multiply with fun!", color: "from-blue-400 to-indigo-500" },
              { emoji: "📖", title: "Urdu Reading", desc: "Learn letters, words & sentences!", color: "from-orange-400 to-amber-500" },
              { emoji: "📕", title: "Stories", desc: "Interactive Urdu stories with choices!", color: "from-purple-400 to-pink-500" },
            ].map((item) => (
              <motion.div key={item.title} variants={fadeInUp} className="kids-card p-5 text-center">
                <div className={`w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center text-2xl`}>
                  {item.emoji}
                </div>
                <h3 className="font-extrabold text-gray-800 mb-1">{item.title}</h3>
                <p className="text-gray-500 text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </motion.div>

          <motion.div
            className="text-center"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            <Link
              href="/kids"
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-orange-400 via-yellow-400 to-green-400 text-white font-extrabold text-lg rounded-2xl shadow-lg hover:shadow-xl hover:scale-105 transition-all"
            >
              <Baby className="w-6 h-6" />
              !شروع کریں — Start Learning!
              <ArrowRight className="w-5 h-5" />
            </Link>
            <p className="text-xs text-gray-400 mt-3">Free &bull; No sign-up &bull; Urdu voice-first &bull; Low bandwidth</p>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-gradient-hero rounded-3xl p-8 sm:p-12 text-white">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { value: "10K+", label: "Active Students" },
                { value: "500+", label: "Expert Teachers" },
                { value: "1000+", label: "Live Classes/Week" },
                { value: "98%", label: "Satisfaction Rate" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-4xl sm:text-5xl font-extrabold mb-2">{stat.value}</p>
                  <p className="text-white/80">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
          >
            <BookOpen className="w-16 h-16 mx-auto mb-6 text-purple-600" />
            <h2 className="text-4xl sm:text-5xl font-extrabold mb-6">
              Ready to Transform Your Learning?
            </h2>
            <p className="text-xl text-gray-600 mb-10">
              Join thousands of students and teachers already using Ustaad AI
            </p>
            <Link
              href="/signup"
              className="btn-primary inline-flex items-center gap-2 text-lg px-10 py-4"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold">Ustaad AI</span>
            </div>
            <p className="text-gray-400">
              &copy; 2026 Ustaad AI. Making education smarter and more accessible.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
