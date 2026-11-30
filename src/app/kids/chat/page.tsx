"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import KidsLayout from "../components/KidsLayout";
import {
  getBotResponse, MASCOT, INITIAL_QUICK_REPLIES, speakUrdu, stopSpeaking,
  ChatResponse,
} from "@/lib/kids/chatbot";
import {
  getKidProfile, addChatMessage, addStars, checkBadges, saveProfile,
  KidProfile, Badge,
} from "@/lib/kids/progress";
import { Send, Mic, MicOff, Volume2, VolumeX, Trophy } from "lucide-react";

interface Message {
  id: string;
  sender: "bot" | "user";
  text: string;
  textUrdu: string;
  quickReplies?: { text: string; textUrdu: string }[];
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "greeting",
      sender: "bot",
      text: MASCOT.greetingEn,
      textUrdu: MASCOT.greeting,
      quickReplies: INITIAL_QUICK_REPLIES,
    },
  ]);
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [newBadges, setNewBadges] = useState<Badge[]>([]);
  const [profile, setProfile] = useState<KidProfile | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<unknown>(null);

  useEffect(() => {
    setProfile(getKidProfile());
    // Load voices for TTS
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: text,
      textUrdu: text,
    };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");

    // Track message count
    let p = getKidProfile();
    if (p) {
      p = addChatMessage(p);
      p = addStars(p, 1);
      const { profile: checked, newBadges: nb } = checkBadges(p);
      p = checked;
      if (nb.length > 0) setNewBadges((prev) => [...prev, ...nb]);
      saveProfile(p);
      setProfile(p);
    }

    // Fetch Gemini response (falls back to pre-scripted on failure)
    setIsTyping(true);
    let response: ChatResponse;
    try {
      const res = await fetch("/api/kids/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.slice(-12).map((m) => ({
            role: m.sender === "bot" ? "bot" : "user",
            textUrdu: m.textUrdu,
          })),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        response = {
          text: data.text,
          textUrdu: data.textUrdu,
          quickReplies: data.quickReplies,
        };
      } else {
        // API unavailable (no key / rate limit) — pre-scripted fallback
        response = getBotResponse(text);
      }
    } catch {
      // Network error — pre-scripted fallback
      response = getBotResponse(text);
    }
    setIsTyping(false);

    const botMsg: Message = {
      id: `bot-${Date.now()}`,
      sender: "bot",
      text: response.text,
      textUrdu: response.textUrdu,
      quickReplies: response.quickReplies,
    };
    setMessages((prev) => [...prev, botMsg]);

    // Auto-speak bot response
    if (!isMuted) {
      speakUrdu(response.textUrdu, response.text);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const toggleListening = () => {
    if (isListening) {
      // Stop
      const rec = recognitionRef.current as { stop?: () => void } | null;
      rec?.stop?.();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech recognition not supported. Please type your message.");
      return;
    }

    const recognition = new (SpeechRecognition as new () => {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: (e: { results: { transcript: string }[][] }) => void;
      onend: () => void;
      onerror: () => void;
      start: () => void;
      stop: () => void;
    })();
    recognition.lang = "ur-PK";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setInput(transcript);
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
    } else {
      stopSpeaking();
      setIsMuted(true);
    }
  };

  return (
    <KidsLayout title="Urdu Dost (Chat)">
      {/* Badge notification */}
      {newBadges.length > 0 && (
        <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="mb-3 bg-yellow-50 border-2 border-yellow-300 rounded-2xl p-2 text-center">
          <p className="text-sm font-bold text-yellow-700 flex items-center justify-center gap-1">
            <Trophy className="w-4 h-4" /> New Badge! {newBadges.map((b) => b.emoji).join(" ")}
          </p>
        </motion.div>
      )}

      {/* Chat container */}
      <div className="flex flex-col h-[calc(100vh-12rem)] max-h-[700px]">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto space-y-3 pb-3">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-2 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.sender === "bot" && (
                  <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0 text-lg">
                    {MASCOT.emoji}
                  </div>
                )}
                <div className={`max-w-[75%] ${msg.sender === "user" ? "order-first" : ""}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 ${
                      msg.sender === "user"
                        ? "bg-blue-500 text-white rounded-br-md"
                        : "bg-white border border-gray-200 text-gray-800 rounded-bl-md"
                    }`}
                  >
                    <p className="text-sm" dir="rtl">{msg.textUrdu}</p>
                    <p className={`text-xs mt-1 ${msg.sender === "user" ? "text-blue-100" : "text-gray-400"}`}>
                      {msg.text}
                    </p>
                    {msg.sender === "bot" && !isMuted && (
                      <button
                        onClick={() => speakUrdu(msg.textUrdu, msg.text)}
                        className="mt-1 text-green-500 hover:text-green-700"
                        title="Listen"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  {/* Quick replies (only on last bot message) */}
                  {msg.sender === "bot" && msg.quickReplies && msg.id === messages[messages.length - 1]?.id && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {msg.quickReplies.map((qr, i) => (
                        <button
                          key={i}
                          onClick={() => sendMessage(qr.text)}
                          className="px-3 py-1.5 bg-green-50 border border-green-200 text-green-700 text-xs font-bold rounded-full hover:bg-green-100 transition-colors"
                        >
                          <span dir="rtl">{qr.textUrdu}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {/* Typing indicator while Gemini thinks */}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-2 justify-start"
            >
              <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0 text-lg">
                {MASCOT.emoji}
              </div>
              <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md px-4 py-3 flex items-center">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </motion.div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input area */}
        <div className="shrink-0 border-t border-gray-200 pt-3">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className={`p-2.5 rounded-full shrink-0 transition-colors ${
                isMuted ? "bg-red-100 text-red-500" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
              }`}
              title={isMuted ? "Unmute voice" : "Mute voice"}
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={toggleListening}
              className={`p-2.5 rounded-full shrink-0 transition-all ${
                isListening
                  ? "bg-red-500 text-white animate-pulse"
                  : "bg-orange-100 text-orange-600 hover:bg-orange-200"
              }`}
              title={isListening ? "Stop listening" : "Speak in Urdu"}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type or speak... (لکھو یا بولو)"
              className="flex-1 px-4 py-2.5 border-2 border-gray-200 rounded-2xl text-sm focus:border-green-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2.5 bg-green-500 text-white rounded-full hover:bg-green-600 disabled:opacity-40 shrink-0 transition-colors"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </KidsLayout>
  );
}
