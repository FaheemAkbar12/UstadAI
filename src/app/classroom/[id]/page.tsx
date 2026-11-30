"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import type { DailyCall, DailyParticipant } from "@daily-co/daily-js";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Monitor,
  Hand,
  PhoneOff,
  MessageCircle,
  Users,
  FileText,
  Bot,
  Send,
  Download,
  Sparkles,
  GraduationCap,
  MoreVertical,
  Circle,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

interface ChatMessage {
  id: string;
  user: string;
  avatar: string;
  message: string;
  time: string;
  isAI: boolean;
}

interface NoteBlock {
  type: string;
  content: string;
  term?: string;
}

// ── Daily.co helpers ─────────────────────────────────────────────────

// Pull a playable MediaStreamTrack out of a participant's track state.
// daily-js only guarantees `track` while state is "playable"; persistentTrack
// is a best-effort fallback (useful on Safari background tabs).
function trackFrom(
  tracks: DailyParticipant["tracks"] | undefined,
  kind: "video" | "audio" | "screenVideo" | "screenAudio"
): MediaStreamTrack | null {
  const t = tracks?.[kind];
  if (!t) return null;
  return t.track ?? t.persistentTrack ?? null;
}

// A track is "off" when the participant isn't sending it at all
// (muted mic/camera, no screenshare running)
function isTrackOff(
  tracks: DailyParticipant["tracks"] | undefined,
  kind: "video" | "audio" | "screenVideo"
): boolean {
  const t = tracks?.[kind];
  return !t || t.state === "off";
}

// How many columns the video grid gets, based on participant count
function gridClass(count: number): string {
  if (count <= 1) return "grid-cols-1";
  if (count <= 4) return "grid-cols-2";
  if (count <= 9) return "grid-cols-2 sm:grid-cols-3";
  return "grid-cols-2 sm:grid-cols-4";
}

// Translate raw Daily.co error codes into something actionable.
// join() rejects with Daily's event object ({ errorMsg, ... }).
function dailyErrorMessage(raw: string | undefined): string {
  const msg = (raw || "").toLowerCase();
  if (msg.includes("account-missing-payment-method")) {
    return "Daily.co needs a payment method on your account before calls can start. Add your card at dashboard.daily.co (Billing) — the free plan's included minutes are not charged — then start the class again.";
  }
  if (msg.includes("invalid-token")) {
    return "Your permission to join this class was rejected. Reload the page to get a fresh invite.";
  }
  if (/expir/.test(msg)) {
    return "This class session expired. Ask the teacher to start a new class.";
  }
  if (/not-found|deleted/.test(msg)) {
    return "This class was ended. Ask the teacher to start a new class.";
  }
  if (/cam|mic|permission/.test(msg)) {
    return "Camera or microphone access was blocked. Allow permissions in your browser, then rejoin the class.";
  }
  return raw || "The video connection failed. The class may have ended — please try again.";
}

// ── Video tile (attaches MediaStreamTracks to a <video> element) ──────

function VideoTile({
  videoTrack,
  audioTrack,
  isLocal,
  label,
  micOn,
  handRaised,
}: {
  videoTrack: MediaStreamTrack | null;
  audioTrack: MediaStreamTrack | null;
  isLocal: boolean;
  label: string;
  micOn?: boolean;
  handRaised?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    // Local audio would feed back into itself — local tiles stay muted
    const streamTracks = (
      isLocal
        ? videoTrack
          ? [videoTrack]
          : []
        : ([videoTrack, audioTrack].filter(Boolean) as MediaStreamTrack[])
    );
    if (streamTracks.length > 0) {
      el.srcObject = new MediaStream(streamTracks);
      el.play().catch(() => {
        // Autoplay can be blocked until the user interacts; clicking the
        // tile retries playback
      });
    } else {
      el.srcObject = null;
    }
  }, [videoTrack, audioTrack, isLocal]);

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden bg-gray-800 ring-1 ring-gray-700">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        className="w-full h-full object-cover"
        style={isLocal ? { transform: "scaleX(-1)" } : undefined}
        onClick={(e) => e.currentTarget.play().catch(() => {})}
      />
      {!videoTrack && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-2xl font-bold">
            {label.substring(0, 2).toUpperCase()}
          </div>
        </div>
      )}
      <div className="absolute bottom-2 left-2 bg-gray-900/70 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1.5 max-w-[85%]">
        <span className="text-white text-xs font-semibold truncate">
          {label}
        </span>
        {micOn === false && (
          <MicOff className="w-3.5 h-3.5 text-red-400 shrink-0" />
        )}
      </div>
      {handRaised && (
        <div className="absolute top-2 right-2 w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center shadow-lg">
          <Hand className="w-4 h-4 text-white" />
        </div>
      )}
    </div>
  );
}

export default function ClassroomPage() {
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();

  // UI state
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [activePanel, setActivePanel] = useState<
    "chat" | "participants" | "notes" | "ai"
  >("chat");
  const [showSidePanel, setShowSidePanel] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [notes] = useState<NoteBlock[]>([]);
  const [isRecording] = useState(true);
  const [aiInput, setAiInput] = useState("");
  const [classDuration, setClassDuration] = useState("00:00");
  const [roomError, setRoomError] = useState("");

  // Daily state
  const callRef = useRef<DailyCall | null>(null);
  const leavingRef = useRef(false);
  const partsRef = useRef<DailyParticipant[]>([]);
  const [hasJoined, setHasJoined] = useState(false);
  const [teacherName, setTeacherName] = useState("");
  const [dailyParts, setDailyParts] = useState<DailyParticipant[]>([]);
  const [raisedHands, setRaisedHands] = useState<Record<string, boolean>>({});

  const chatEndRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<Date>(new Date());

  const classroomId = params.id as string;
  const isTeacher = user?.role === "teacher";

  // ── Push a chat message into the side panel ───────────────────────
  const pushMessage = (sender: string, text: string, isSystem = false) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}-${Math.random()}`,
        user: isSystem ? "Ustaad AI" : sender,
        avatar: isSystem ? "✋" : sender.substring(0, 2).toUpperCase(),
        message: text,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isAI: isSystem,
      },
    ]);
  };

  // ── Fetch the Daily room credentials and join the call ────────────
  useEffect(() => {
    if (!user) return;
    let destroyed = false;
    let roomPoll: ReturnType<typeof setInterval> | null = null;
    let call: DailyCall | null = null;

    const redirectToDash = () => {
      router.push(user?.role === "teacher" ? "/teacher" : "/student");
    };

    // Meeting ended under us (room expired/deleted) — close the session.
    // Normal leaves go through handleLeave, which sets leavingRef first.
    const endForEveryone = async () => {
      if (leavingRef.current) return;
      leavingRef.current = true;
      if (user?.role === "teacher") {
        await fetch("/api/classroom/end", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ classroomId }),
        }).catch(() => {
          // Class also auto-closes via the 4h stale timeout
        });
      }
      redirectToDash();
    };

    async function init() {
      try {
        // 1. Look up the Daily room URL + a meeting token minted for this user
        const res = await fetch(
          `/api/classroom/room?classroomId=${encodeURIComponent(classroomId)}`
        );
        const data = await res.json();
        if (!res.ok) {
          setRoomError(data.error || "Class not found");
          return;
        }
        if (destroyed) return;
        setTeacherName(data.teacherName || "");

        // 2. Create the headless Daily call object (dynamic import keeps
        //    daily-js out of the server-rendered bundle)
        const Daily = (await import("@daily-co/daily-js")).default;
        if (destroyed) return;
        call = Daily.createCallObject({
          dailyConfig: {
            // Raise the mic encoding bitrate well above the speech default
            // so voices sound full instead of muffled. Browser processing
            // (echo cancellation, noise suppression, auto gain) stays on —
            // "music" mode would disable those and echo badly on laptop
            // speakers. Requires SFU mode, which Daily uses by default.
            micAudioMode: { bitrate: 128000, stereo: false },
          },
        });
        callRef.current = call;

        call.on("joined-meeting", () => {
          setHasJoined(true);
          syncParticipants();
        });

        const syncParticipants = () => {
          if (!call) return;
          // participants() maps "local" + remote session ids → de-duplicate
          const seen = new Set<string>();
          const list = Object.values(call.participants()).filter((p) => {
            if (seen.has(p.session_id)) return false;
            seen.add(p.session_id);
            return true;
          });
          partsRef.current = list;
          setDailyParts(list);
          // Keep our control bar in sync with the real device state
          const local = list.find((p) => p.local);
          if (local) {
            setIsMicOn(!isTrackOff(local.tracks, "audio"));
            setIsCameraOn(!isTrackOff(local.tracks, "video"));
            setIsScreenSharing(!isTrackOff(local.tracks, "screenVideo"));
          }
        };
        // Daily fires fine-grained participant events (no batched
        // "participants-updated" in this daily-js version) — resync on each
        call.on("participant-joined", syncParticipants);
        call.on("participant-updated", syncParticipants);
        call.on("participant-left", syncParticipants);

        // Class chat + hand raise travel over Daily app messages
        call.on("app-message", (e) => {
          const ev = e as { data?: string; fromId?: string };
          try {
            const msg = JSON.parse(ev.data || "{}") as {
              t?: string;
              text?: string;
              name?: string;
              raised?: boolean;
            };
            if (msg.t === "chat" && msg.text) {
              const sender =
                partsRef.current.find((p) => p.session_id === ev.fromId)
                  ?.user_name ||
                msg.name ||
                "Guest";
              pushMessage(sender, msg.text);
            } else if (msg.t === "hand" && ev.fromId) {
              const raised = !!msg.raised;
              setRaisedHands((prev) => ({
                ...prev,
                [ev.fromId as string]: raised,
              }));
              if (raised) {
                const name =
                  partsRef.current.find((p) => p.session_id === ev.fromId)
                    ?.user_name ||
                  msg.name ||
                  "Someone";
                pushMessage(name, `${name} raised their hand`, true);
              }
            }
          } catch {
            // Malformed message — ignore
          }
        });

        call.on("error", (e) => {
          const ev = e as {
            errorMsg?: string;
            type?: string;
            error?: { type?: string; msg?: string };
          };
          const msg = (ev.errorMsg || "").toLowerCase();
          const detail = (ev.error?.msg || "").toLowerCase();
          // Ending a class deletes its Daily room, which ejects everyone
          // still connected ("room was deleted" / "meeting has ended").
          // That is normal teardown, not a failure — exit to the dashboard
          // like the room-poll fallback does, and skip the alarming log.
          // (endForEveryone is a no-op when we chose to leave ourselves.)
          if (
            ev.error?.type === "no-room" ||
            /room was deleted|meeting has ended/.test(`${msg} ${detail}`)
          ) {
            void endForEveryone();
            return;
          }
          const isFatal =
            ev.type === "fatal" ||
            /expir|not-found|deleted|left the meeting|payment|invalid-token/.test(msg);
          if (isFatal && !leavingRef.current) {
            console.error("Daily error:", ev);
            setRoomError(dailyErrorMessage(ev.errorMsg));
          } else {
            // Non-fatal errors (e.g. a blocked camera) shouldn't kill the
            // UI — log quietly so benign noise doesn't look like a crash
            console.warn("Daily error (non-fatal):", ev);
          }
        });

        // 3. Join the room — the token authenticates us and carries our name
        await call.join({
          url: data.url as string,
          token: data.token as string,
          userName: user!.name,
        });
        if (destroyed) {
          // Effect cleaned up mid-join — drop this zombie call object without
          // triggering the "meeting ended" flow
          call.leave().catch(() => {});
          call.destroy().catch(() => {});
          return;
        }
        setHasJoined(true);
        syncParticipants();

        // Attach only once we're committed to this call instance, so the
        // zombie cleanup above can't fire it
        call.on("left-meeting", () => {
          void endForEveryone();
        });

        // Students: if the teacher ends the class, the room endpoint starts
        // returning 404 — pick that up and leave cleanly
        if (user!.role !== "teacher") {
          roomPoll = setInterval(async () => {
            try {
              const r = await fetch(
                `/api/classroom/room?classroomId=${encodeURIComponent(classroomId)}`
              );
              if (r.status === 404 && !leavingRef.current) {
                leavingRef.current = true;
                pushMessage("Ustaad AI", "The teacher ended this class", true);
                callRef.current?.leave().catch(() => {});
                callRef.current?.destroy().catch(() => {});
                callRef.current = null;
                redirectToDash();
              }
            } catch {
              // Network hiccup — try again next tick
            }
          }, 10000);
        }
      } catch (err) {
        console.error("Failed to join Daily room:", err);
        // Daily rejects join() with its own event object ({ errorMsg })
        const dailyErr = err as { errorMsg?: string };
        const fallback = err instanceof Error ? err.message : undefined;
        setRoomError(dailyErrorMessage(dailyErr.errorMsg || fallback));
        // Tear down the half-joined call object so nothing lingers
        try {
          call?.leave();
        } catch {
          // Not connected
        }
        try {
          call?.destroy();
        } catch {
          // Already destroyed
        }
        if (callRef.current === call) callRef.current = null;
      }
    }

    init();

    return () => {
      destroyed = true;
      if (roomPoll) clearInterval(roomPoll);
      const c = callRef.current;
      if (c) {
        c.leave().catch(() => {});
        c.destroy().catch(() => {});
      }
      callRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, classroomId]);

  // ── Class timer ────────────────────────────────────────────────────
  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Math.floor(
        (Date.now() - startTimeRef.current.getTime()) / 1000
      );
      const mins = Math.floor(elapsed / 60).toString().padStart(2, "0");
      const secs = (elapsed % 60).toString().padStart(2, "0");
      setClassDuration(`${mins}:${secs}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // ── Chat auto-scroll ──────────────────────────────────────────────
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Handlers ──────────────────────────────────────────────────────
  const toggleMic = () => {
    const call = callRef.current;
    if (!call) return;
    call.setLocalAudio(!isMicOn);
    // Button state updates via participants-updated
  };

  const toggleCamera = () => {
    const call = callRef.current;
    if (!call) return;
    call.setLocalVideo(!isCameraOn);
  };

  const toggleScreenShare = () => {
    const call = callRef.current;
    if (!call) return;
    if (isScreenSharing) call.stopScreenShare();
    else call.startScreenShare();
  };

  const toggleHand = () => {
    const call = callRef.current;
    const next = !isHandRaised;
    setIsHandRaised(next);
    const local = partsRef.current.find((p) => p.local);
    if (local) {
      setRaisedHands((prev) => ({ ...prev, [local.session_id]: next }));
    }
    try {
      call?.sendAppMessage(
        JSON.stringify({ t: "hand", raised: next, name: user?.name })
      );
    } catch {
      // Not joined yet
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    // Broadcast to everyone in the room via Daily app messages
    try {
      callRef.current?.sendAppMessage(
        JSON.stringify({ t: "chat", text: newMessage, name: user?.name })
      );
    } catch {
      // Not joined yet — message stays local
    }
    pushMessage(user?.name || "You", newMessage);
    setNewMessage("");
  };

  const handleAiQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim()) return;
    pushMessage(user?.name || "You", aiInput);
    setAiInput("");
    setActivePanel("chat");
  };

  const downloadNotes = () => {
    if (notes.length === 0) return;
    let markdown = "# Lecture Notes\n\n";
    markdown += "**Date:** " + new Date().toLocaleDateString() + "\n";
    markdown += "**Teacher:** " + (user?.name || "") + "\n\n";
    notes.forEach((note) => {
      if (note.type === "heading")
        markdown += `## ${note.content}\n`;
      else if (note.type === "subheading")
        markdown += `### ${note.content}\n`;
      else if (note.type === "bullet")
        markdown += `- ${note.content}\n`;
      else if (note.type === "definition" && "term" in note)
        markdown += `**${note.term}:** ${note.content}\n`;
      else if (note.type === "keypoint")
        markdown += `> **Key Point:** ${note.content}\n`;
    });
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lecture-notes.md";
    a.click();
  };

  const handleLeave = async () => {
    leavingRef.current = true;
    const call = callRef.current;
    try {
      await call?.leave();
    } catch {
      // Not joined
    }
    try {
      await call?.destroy();
    } catch {
      // Already destroyed
    }
    callRef.current = null;
    // End the class session (and delete the Daily room) if teacher
    if (user?.role === "teacher") {
      try {
        await fetch("/api/classroom/end", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ classroomId }),
        });
      } catch {
        // proceed
      }
    }
    router.push(user?.role === "teacher" ? "/teacher" : "/student");
  };

  // ── Derived display list for the People panel ─────────────────────
  const displayParticipants: {
    id: string;
    name: string;
    role: string;
    avatar: string;
    isLocal: boolean;
    handRaised: boolean;
  }[] = dailyParts.map((p) => {
    const name = (p.local ? user?.name : p.user_name) || "Guest";
    const isTeacherUser = p.local
      ? user?.role === "teacher"
      : !!teacherName && name === teacherName;
    return {
      id: p.session_id,
      name,
      role: isTeacherUser ? "teacher" : "student",
      avatar: name.substring(0, 2).toUpperCase() || "GU",
      isLocal: p.local,
      handRaised: !!raisedHands[p.session_id],
    };
  });

  // Local participant first in the grid, then remotes by join order
  const sortedParts = [
    ...dailyParts.filter((p) => p.local),
    ...dailyParts.filter((p) => !p.local),
  ];

  // The screenshare tile, if anyone is sharing
  const sharer = dailyParts.find((p) => trackFrom(p.tracks, "screenVideo"));
  const remoteCount = dailyParts.filter((p) => !p.local).length;

  // ── Connection status (derived from join state + participants) ──
  const connectionStatus = roomError
    ? "Disconnected"
    : !hasJoined
      ? "Connecting..."
      : isTeacher && remoteCount === 0
        ? "Waiting for students..."
        : "Connected";
  const isConnected = hasJoined && !roomError;
  return (
    <div className="h-screen flex flex-col bg-gray-900 overflow-hidden">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-4 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-sm sm:text-base">
              Live Class
            </h1>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <Circle className="w-2 h-2 fill-red-500 text-red-500 animate-pulse" />
                LIVE
              </span>
              <span>•</span>
              <span>{displayParticipants.length} participants</span>
              <span>•</span>
              <span>{classDuration}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Connection indicator */}
          <span
            className={`px-2 py-1 text-xs font-bold rounded-full flex items-center gap-1 ${
              isConnected
                ? "bg-green-500/20 text-green-400"
                : "bg-yellow-500/20 text-yellow-400"
            }`}
          >
            {isConnected ? (
              <Wifi className="w-3 h-3" />
            ) : (
              <WifiOff className="w-3 h-3" />
            )}
            {connectionStatus}
          </span>
          {isRecording && (
            <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs font-bold rounded-full flex items-center gap-1">
              <Circle className="w-2 h-2 fill-red-500" />
              AI Notes
            </span>
          )}
          <button className="p-2 text-gray-400 hover:text-white">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Video Area */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Daily renders into our own custom video grid */}
          <div className="flex-1 p-3 min-h-0 relative">
            <div className="w-full h-full flex flex-col gap-3 min-h-0">
              {/* Screenshare tile (large, on top) */}
              {sharer && (
                <div className="h-2/3 min-h-0 shrink-0">
                  <VideoTile
                    videoTrack={trackFrom(sharer.tracks, "screenVideo")}
                    audioTrack={
                      sharer.local
                        ? null
                        : trackFrom(sharer.tracks, "screenAudio")
                    }
                    isLocal={false}
                    label={`${
                      (sharer.local ? user?.name : sharer.user_name) || "Someone"
                    }'s screen`}
                  />
                </div>
              )}

              {/* Participant tiles */}
              <div
                className={`min-h-0 flex-1 grid gap-3 auto-rows-[minmax(150px,1fr)] overflow-y-auto ${gridClass(
                  sortedParts.length
                )}`}
              >
                {sortedParts.map((p) => (
                  <VideoTile
                    key={p.session_id}
                    videoTrack={trackFrom(p.tracks, "video")}
                    audioTrack={p.local ? null : trackFrom(p.tracks, "audio")}
                    isLocal={p.local}
                    label={(p.local ? user?.name : p.user_name) || "Guest"}
                    micOn={!isTrackOff(p.tracks, "audio")}
                    handRaised={!!raisedHands[p.session_id]}
                  />
                ))}
              </div>
            </div>

            {/* Room error state */}
            {roomError && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900/95">
                <div className="text-center max-w-md">
                  <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-red-500/20 to-orange-500/20 flex items-center justify-center">
                    <WifiOff className="w-12 h-12 text-red-400" />
                  </div>
                  <h3 className="text-white font-bold text-lg mb-1">
                    Can&apos;t join this class
                  </h3>
                  <p className="text-gray-400 text-sm mb-4">{roomError}</p>
                  <button
                    onClick={() =>
                      router.push(isTeacher ? "/teacher" : "/student")
                    }
                    className="px-5 py-2 bg-purple-500 text-white text-sm font-bold rounded-xl hover:bg-purple-600 transition-colors"
                  >
                    Back to dashboard
                  </button>
                </div>
              </div>
            )}

            {/* Connecting overlay */}
            {!roomError && !hasJoined && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 backdrop-blur-sm">
                <div className="text-center">
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center animate-pulse">
                    <Wifi className="w-10 h-10 text-blue-400" />
                  </div>
                  <h3 className="text-white font-bold text-lg mb-1">
                    Connecting to class...
                  </h3>
                  <p className="text-gray-400 text-sm">{connectionStatus}</p>
                  <p className="text-gray-500 text-xs mt-2">
                    Setting up video — this usually takes a few seconds
                  </p>
                </div>
              </div>
            )}

            {/* Waiting hint for the teacher (keeps their video visible) */}
            {!roomError && hasJoined && isTeacher && remoteCount === 0 && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-gray-800/90 backdrop-blur-sm px-5 py-3 rounded-xl border border-gray-700 text-center">
                <Users className="w-6 h-6 text-purple-400 mx-auto mb-1" />
                <p className="text-white text-sm font-semibold">
                  Waiting for students to join...
                </p>
                <p className="text-gray-400 text-xs">
                  Students will see a notification on their dashboard.
                </p>
              </div>
            )}
          </div>

          {/* Controls Bar */}
          <div className="bg-gray-800/95 backdrop-blur-sm border-t border-gray-700 px-3 py-3 flex items-center justify-center gap-2 sm:gap-3 shrink-0 z-10">
            <button
              onClick={toggleMic}
              title={isMicOn ? "Mute microphone" : "Unmute microphone"}
              className={`p-2.5 rounded-full transition-all ${
                isMicOn
                  ? "bg-gray-700 text-white hover:bg-gray-600"
                  : "bg-red-500 text-white hover:bg-red-600"
              }`}
            >
              {isMicOn ? (
                <Mic className="w-5 h-5" />
              ) : (
                <MicOff className="w-5 h-5" />
              )}
            </button>
            <button
              onClick={toggleCamera}
              title={isCameraOn ? "Turn off camera" : "Turn on camera"}
              className={`p-2.5 rounded-full transition-all ${
                isCameraOn
                  ? "bg-gray-700 text-white hover:bg-gray-600"
                  : "bg-red-500 text-white hover:bg-red-600"
              }`}
            >
              {isCameraOn ? (
                <Video className="w-5 h-5" />
              ) : (
                <VideoOff className="w-5 h-5" />
              )}
            </button>
            <button
              onClick={toggleScreenShare}
              title={isScreenSharing ? "Stop sharing" : "Share screen"}
              className={`p-2.5 rounded-full transition-all ${
                isScreenSharing
                  ? "bg-blue-500 text-white hover:bg-blue-600"
                  : "bg-gray-700 text-white hover:bg-gray-600"
              }`}
            >
              <Monitor className="w-5 h-5" />
            </button>
            <button
              onClick={toggleHand}
              title={isHandRaised ? "Lower hand" : "Raise hand"}
              className={`p-2.5 rounded-full transition-all ${
                isHandRaised
                  ? "bg-yellow-500 text-white hover:bg-yellow-600"
                  : "bg-gray-700 text-white hover:bg-gray-600"
              }`}
            >
              <Hand className="w-5 h-5" />
            </button>
            <div className="w-px h-7 bg-gray-600 mx-1" />
            <button
              onClick={() => setShowSidePanel(!showSidePanel)}
              title={showSidePanel ? "Close panel" : "Open chat"}
              className={`p-2.5 rounded-full transition-all ${
                showSidePanel
                  ? "bg-purple-500 text-white hover:bg-purple-600"
                  : "bg-gray-700 text-white hover:bg-gray-600"
              }`}
            >
              <MessageCircle className="w-5 h-5" />
            </button>
            <button
              onClick={handleLeave}
              title="Leave class"
              className="p-2.5 px-5 rounded-full bg-red-500 text-white hover:bg-red-600 flex items-center gap-2 font-semibold transition-all"
            >
              <PhoneOff className="w-5 h-5" />
              <span className="hidden sm:inline text-sm">Leave</span>
            </button>
          </div>
        </div>

        {/* Side Panel */}
        <AnimatePresence>
          {showSidePanel && (
            <motion.aside
              className="w-80 lg:w-96 bg-gray-800 border-l border-gray-700 flex flex-col shrink-0"
              initial={{ x: 400, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 400, opacity: 0 }}
            >
              {/* Panel Tabs */}
              <div className="flex border-b border-gray-700 shrink-0">
                {[
                  { id: "chat", icon: MessageCircle, label: "Chat" },
                  { id: "participants", icon: Users, label: "People" },
                  { id: "notes", icon: FileText, label: "AI Notes" },
                  { id: "ai", icon: Bot, label: "AI Q&A" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() =>
                      setActivePanel(tab.id as typeof activePanel)
                    }
                    className={`flex-1 py-3 flex flex-col items-center gap-1 text-xs font-medium transition-colors ${
                      activePanel === tab.id
                        ? "text-purple-400 border-b-2 border-purple-400"
                        : "text-gray-400 hover:text-gray-300"
                    }`}
                  >
                    <tab.icon className="w-5 h-5" />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Panel Content */}
              <div className="flex-1 overflow-hidden flex flex-col">
                {/* Chat Panel */}
                {activePanel === "chat" && (
                  <>
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      {messages.length === 0 && (
                        <p className="text-gray-500 text-xs text-center py-6">
                          Messages are visible to everyone in the class
                        </p>
                      )}
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex gap-2 ${
                            msg.isAI
                              ? "bg-purple-500/10 -mx-4 px-4 py-2"
                              : ""
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                              msg.isAI
                                ? "bg-gradient-to-br from-purple-500 to-pink-500"
                                : "bg-gradient-to-br from-blue-500 to-cyan-500"
                            }`}
                          >
                            {msg.avatar}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-white text-sm">
                                {msg.user}
                              </span>
                              {msg.isAI && (
                                <Sparkles className="w-3 h-3 text-purple-400" />
                              )}
                              <span className="text-gray-500 text-xs">
                                {msg.time}
                              </span>
                            </div>
                            <p className="text-gray-300 text-sm mt-0.5">
                              {msg.message}
                            </p>
                          </div>
                        </div>
                      ))}
                      <div ref={chatEndRef} />
                    </div>
                    <form
                      onSubmit={handleSendMessage}
                      className="p-4 border-t border-gray-700 shrink-0"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder="Type a message..."
                          className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                          type="submit"
                          className="p-2 bg-purple-500 text-white rounded-xl hover:bg-purple-600"
                        >
                          <Send className="w-5 h-5" />
                        </button>
                      </div>
                    </form>
                  </>
                )}

                {/* Participants Panel */}
                {activePanel === "participants" && (
                  <div className="flex-1 overflow-y-auto p-4">
                    <p className="text-gray-400 text-xs font-semibold uppercase mb-3">
                      In Class ({displayParticipants.length})
                    </p>
                    <div className="space-y-2">
                      {displayParticipants.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-700/50"
                        >
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                              p.role === "teacher"
                                ? "bg-gradient-to-br from-purple-500 to-pink-500"
                                : "bg-gradient-to-br from-blue-500 to-cyan-500"
                            }`}
                          >
                            {p.avatar}
                          </div>
                          <div className="flex-1">
                            <p className="text-white font-medium text-sm">
                              {p.name}
                              {p.isLocal && " (You)"}
                            </p>
                            <p className="text-gray-400 text-xs">
                              {p.role === "teacher" ? "Teacher" : "Student"}
                            </p>
                          </div>
                          {p.handRaised && (
                            <Hand className="w-4 h-4 text-yellow-400" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI Notes Panel */}
                {activePanel === "notes" && (
                  <>
                    <div className="flex items-center justify-between p-4 border-b border-gray-700 shrink-0">
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-orange-400" />
                        <span className="font-bold text-white">
                          Live Lecture Notes
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isRecording && (
                          <span className="flex items-center gap-1 text-xs text-red-400">
                            <Circle className="w-2 h-2 fill-red-500 animate-pulse" />
                            Recording
                          </span>
                        )}
                        <button
                          onClick={downloadNotes}
                          className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700"
                          title="Download Notes"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {notes.map((note, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                        >
                          {note.type === "heading" && (
                            <h2 className="text-lg font-bold text-white mb-2">
                              {note.content}
                            </h2>
                          )}
                          {note.type === "subheading" && (
                            <h3 className="text-sm font-bold text-purple-400 mt-4 mb-2">
                              {note.content}
                            </h3>
                          )}
                          {note.type === "bullet" && (
                            <div className="flex items-start gap-2 py-1">
                              <span className="w-1.5 h-1.5 bg-purple-400 rounded-full mt-2 shrink-0" />
                              <p className="text-gray-300 text-sm">
                                {note.content}
                              </p>
                            </div>
                          )}
                          {note.type === "definition" && (
                            <div className="bg-blue-500/10 border-l-2 border-blue-400 p-3 rounded-r-lg my-2">
                              <p className="text-blue-300 font-bold text-xs uppercase mb-1">
                                Definition
                              </p>
                              <p className="text-white font-semibold text-sm">
                                {"term" in note ? note.term : ""}
                              </p>
                              <p className="text-gray-300 text-sm">
                                {note.content}
                              </p>
                            </div>
                          )}
                          {note.type === "keypoint" && (
                            <div className="bg-yellow-500/10 border-l-2 border-yellow-400 p-3 rounded-r-lg my-2">
                              <p className="text-yellow-300 font-bold text-xs uppercase mb-1">
                                Key Point
                              </p>
                              <p className="text-gray-300 text-sm">
                                {note.content}
                              </p>
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </>
                )}

                {/* AI Q&A Panel */}
                {activePanel === "ai" && (
                  <>
                    <div className="flex-1 overflow-y-auto p-4">
                      <div className="text-center mb-6">
                        <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                          <Bot className="w-9 h-9 text-white" />
                        </div>
                        <h3 className="text-white font-bold">
                          AI Study Assistant
                        </h3>
                        <p className="text-gray-400 text-sm mt-1">
                          Ask me anything about the current lecture!
                        </p>
                      </div>
                      <div className="space-y-3">
                        <div className="bg-gray-700/50 rounded-xl p-3">
                          <p className="text-gray-300 text-sm">Try asking:</p>
                          <ul className="mt-2 space-y-2">
                            {[
                              "What is backpropagation?",
                              "Summarize the last 10 minutes",
                              "Explain the chain rule",
                            ].map((q, i) => (
                              <li key={i}>
                                <button
                                  onClick={() => setAiInput(q)}
                                  className="w-full text-left text-purple-400 text-sm hover:text-purple-300 transition-colors"
                                >
                                  &quot;{q}&quot;
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                    <form
                      onSubmit={handleAiQuestion}
                      className="p-4 border-t border-gray-700 shrink-0"
                    >
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={aiInput}
                          onChange={(e) => setAiInput(e.target.value)}
                          placeholder="Ask the AI assistant..."
                          className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <button
                          type="submit"
                          className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:opacity-90"
                        >
                          <Send className="w-5 h-5" />
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
