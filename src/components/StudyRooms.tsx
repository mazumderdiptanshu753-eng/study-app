import React, { useState, useEffect, useRef } from "react";
import {
  Users,
  Plus,
  LogIn,
  LogOut,
  Copy,
  Check,
  Send,
  BookOpen,
  Trophy,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Share2,
  DownloadCloud,
  FileDown,
  Trash2,
  RefreshCw,
  Wifi,
  WifiOff,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Paperclip,
  MessageSquare,
} from "lucide-react";
import { Language } from "../lib/translations";
import { ThemeConfig } from "../lib/themes";
import { StudentProfile, StudyNote } from "../types";
import { BUILTIN_QUIZ_PACKS, OfflineQuizPack } from "../lib/offlineQuizPacks";
import { saveStudyNoteOffline } from "../lib/offlineVault";
import { exportStudyNoteToPdf } from "../lib/notePdfExport";

interface StudyRoomsProps {
  lang: Language;
  theme: ThemeConfig;
  profile: StudentProfile | null;
  notes: StudyNote[];
}

interface PublicRoomSummary {
  code: string;
  name: string;
  subject: string;
  description: string;
  isPublic: boolean;
  hostName: string;
  hostEmail: string;
  createdAt: string;
  onlineCount: number;
  notesCount: number;
  hasActiveQuiz: boolean;
  timerRunning: boolean;
  timerMode: "focus" | "break";
}

interface RoomMember {
  email: string;
  name: string;
  avatarUrl?: string;
  role: "Admin" | "Student";
  status: "focusing" | "ready" | "break" | "help";
  joinedAt: string;
}

interface RoomChatMessage {
  id: string;
  senderEmail: string;
  senderName: string;
  avatarUrl?: string;
  text: string;
  timestamp: string;
  kind?: "chat" | "system";
}

interface RoomSharedNote {
  id: string;
  title: string;
  subject: string;
  content: string;
  sharedByEmail: string;
  sharedByName: string;
  timestamp: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentType?: "pdf" | "image";
  summaryPoints?: string[];
}

interface RoomTimerState {
  mode: "focus" | "break";
  durationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  endsAt: number | null;
  updatedBy: string;
}

interface RoomQuizQuestion {
  id: string;
  questionEn: string;
  questionBn: string;
  optionsEn: string[];
  optionsBn: string[];
  correctIndex: number;
  explanationEn: string;
  explanationBn: string;
}

interface RoomQuizPlayerScore {
  email: string;
  name: string;
  avatarUrl?: string;
  score: number;
  correctCount: number;
  answeredCount: number;
}

interface RoomQuizState {
  id: string;
  packId: string;
  titleEn: string;
  titleBn: string;
  startedBy: string;
  status: "active" | "revealed" | "finished";
  currentQuestionIndex: number;
  questionStartedAt: number;
  questions: RoomQuizQuestion[];
  answersByQuestion: Record<
    number,
    Record<string, { selectedIndex: number; isCorrect: boolean; points: number }>
  >;
  leaderboard: RoomQuizPlayerScore[];
}

interface ActiveRoomState {
  code: string;
  name: string;
  subject: string;
  description: string;
  isPublic: boolean;
  hostEmail: string;
  hostName: string;
  createdAt: string;
  members: RoomMember[];
  messages: RoomChatMessage[];
  sharedNotes: RoomSharedNote[];
  timer: RoomTimerState;
  activeQuiz: RoomQuizState | null;
}

function formatTimerClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function StudyRooms({
  lang,
  theme,
  profile,
  notes,
}: StudyRoomsProps) {
  const isBn = lang === "bn";
  const myEmail = (profile?.email || "student@studyhub.local").toLowerCase();
  const myName = profile?.fullName || "Student";
  const myAvatar = profile?.avatarUrl || "🎓";
  const myRole = profile?.role === "Admin" ? "Admin" : "Student";

  // Lobby state
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create room form state
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomSubject, setNewRoomSubject] = useState("Mathematics");
  const [newRoomDesc, setNewRoomDesc] = useState("");
  const [newRoomPublic, setNewRoomPublic] = useState(true);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);

  // Active room & WebSocket state
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem("active_study_room_code");
    } catch {
      return null;
    }
  });
  const [roomState, setRoomState] = useState<ActiveRoomState | null>(null);
  const [wsStatus, setWsStatus] = useState<"disconnected" | "connecting" | "connected" | "reconnecting">("disconnected");
  const [roomSubTab, setRoomSubTab] = useState<"chat" | "notes" | "quiz">("chat");
  const [copiedCode, setCopiedCode] = useState(false);
  const [myStatus, setMyStatus] = useState<RoomMember["status"]>("focusing");
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Shared notes composer state
  const [showNoteComposer, setShowNoteComposer] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteAttachmentUrl, setNoteAttachmentUrl] = useState<string>("");
  const [noteAttachmentName, setNoteAttachmentName] = useState<string>("");
  const [noteAttachmentType, setNoteAttachmentType] = useState<"pdf" | "image" | undefined>(undefined);
  const [savedOfflineNoteIds, setSavedOfflineNoteIds] = useState<Set<string>>(new Set());

  // Timer tick state
  const [displaySeconds, setDisplaySeconds] = useState<number>(25 * 60);

  // WebSocket refs
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptRef = useRef<number>(0);

  const showNotice = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => {
      setBannerMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const fetchPublicRooms = async () => {
    setIsLoadingRooms(true);
    try {
      const res = await fetch("/api/study-rooms");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setPublicRooms(data);
        }
      }
    } catch {
      // Offline or unreachable
    } finally {
      setIsLoadingRooms(false);
    }
  };

  useEffect(() => {
    if (!activeRoomCode) {
      fetchPublicRooms();
    }
  }, [activeRoomCode]);

  // Synchronized client-side timer display driven strictly by server endsAt timestamp
  useEffect(() => {
    if (!roomState?.timer) return;
    const updateClock = () => {
      const t = roomState.timer;
      if (t.isRunning && t.endsAt) {
        const rem = Math.max(0, Math.ceil((t.endsAt - Date.now()) / 1000));
        setDisplaySeconds(rem);
      } else {
        setDisplaySeconds(t.remainingSeconds);
      }
    };
    updateClock();
    const id = setInterval(updateClock, 500);
    return () => clearInterval(id);
  }, [roomState?.timer]);

  // Auto-scroll chat feed
  useEffect(() => {
    if (roomSubTab === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [roomState?.messages.length, roomSubTab]);

  // Real WebSocket lifecycle with automatic reconnection & full state reconciliation
  useEffect(() => {
    if (!activeRoomCode) {
      setRoomState(null);
      setWsStatus("disconnected");
      return;
    }

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      setWsStatus(reconnectAttemptRef.current > 0 ? "reconnecting" : "connecting");

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const params = new URLSearchParams({
        code: activeRoomCode,
        email: myEmail,
        name: myName,
        avatar: myAvatar,
        role: myRole,
      });
      const wsUrl = `${protocol}//${window.location.host}/ws/study-rooms?${params.toString()}`;

      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        if (cancelled) return;
        reconnectAttemptRef.current = 0;
        setWsStatus("connected");
      };

      socket.onmessage = (event) => {
        if (cancelled) return;
        try {
          const data = JSON.parse(event.data);
          switch (data.type) {
            case "room:sync": {
              if (data.room) {
                setRoomState(data.room);
                setLobbyError(null);
              }
              break;
            }
            case "presence:updated": {
              setRoomState((prev) =>
                prev ? { ...prev, members: data.members || [] } : prev
              );
              break;
            }
            case "chat:message": {
              if (!data.message?.id) break;
              setRoomState((prev) => {
                if (!prev) return prev;
                if (prev.messages.some((m) => m.id === data.message.id)) {
                  return prev;
                }
                return {
                  ...prev,
                  messages: [...prev.messages, data.message].slice(-120),
                };
              });
              break;
            }
            case "note:shared": {
              if (!data.note?.id) break;
              setRoomState((prev) => {
                if (!prev) return prev;
                if (prev.sharedNotes.some((n) => n.id === data.note.id)) {
                  return prev;
                }
                return {
                  ...prev,
                  sharedNotes: [data.note, ...prev.sharedNotes],
                };
              });
              break;
            }
            case "note:deleted": {
              setRoomState((prev) =>
                prev
                  ? {
                      ...prev,
                      sharedNotes: prev.sharedNotes.filter(
                        (n) => n.id !== data.noteId
                      ),
                    }
                  : prev
              );
              break;
            }
            case "timer:updated": {
              if (data.timer) {
                setRoomState((prev) =>
                  prev ? { ...prev, timer: data.timer } : prev
                );
              }
              break;
            }
            case "quiz:updated": {
              setRoomState((prev) =>
                prev ? { ...prev, activeQuiz: data.quiz || null } : prev
              );
              break;
            }
            case "room:closed": {
              setLobbyError(
                isBn
                  ? "হোস্ট এই স্টাডি রুমটি বন্ধ করেছেন।"
                  : data.message || "Study room was closed."
              );
              leaveRoom();
              break;
            }
            case "error": {
              setLobbyError(data.message || "Room connection error.");
              leaveRoom();
              break;
            }
          }
        } catch {
          // Ignore invalid JSON
        }
      };

      socket.onclose = (ev) => {
        if (cancelled) return;
        wsRef.current = null;
        // 1008 = policy violation (invalid room code / room not found) -> do not loop
        if (ev.code === 1008 || ev.code === 1000) {
          setWsStatus("disconnected");
          return;
        }
        setWsStatus("reconnecting");
        reconnectAttemptRef.current += 1;
        const delay = Math.min(8000, 1000 * Math.pow(1.5, reconnectAttemptRef.current));
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      socket.onerror = () => {
        // Handled by onclose reconnection
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        try {
          wsRef.current.close(1000, "Component cleanup");
        } catch {}
        wsRef.current = null;
      }
    };
  }, [activeRoomCode, myEmail, myName, myAvatar, myRole]);

  const sendEvent = (payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  };

  const enterRoom = (code: string) => {
    const clean = code.trim().toUpperCase();
    setActiveRoomCode(clean);
    try {
      sessionStorage.setItem("active_study_room_code", clean);
    } catch {}
  };

  const leaveRoom = () => {
    setActiveRoomCode(null);
    setRoomState(null);
    try {
      sessionStorage.removeItem("active_study_room_code");
    } catch {}
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLobbyError(null);
    const clean = joinCodeInput.trim().toUpperCase();
    if (!clean) return;
    try {
      const res = await fetch(`/api/study-rooms/${encodeURIComponent(clean)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setLobbyError(
          err.error ||
            (isBn
              ? "এই কোড দিয়ে কোনো স্টাডি রুম পাওয়া যায়নি।"
              : "No study room found with this code.")
        );
        return;
      }
      enterRoom(clean);
      setJoinCodeInput("");
    } catch {
      setLobbyError(
        isBn
          ? "সার্ভারে যুক্ত হতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ চেক করুন।"
          : "Could not reach server. Please check your internet connection."
      );
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setLobbyError(null);
    if (!newRoomName.trim()) return;
    setIsCreatingRoom(true);
    try {
      const res = await fetch("/api/study-rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newRoomName.trim(),
          subject: newRoomSubject,
          description: newRoomDesc.trim(),
          isPublic: newRoomPublic,
          hostEmail: myEmail,
          hostName: myName,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLobbyError(data.error || "Could not create room.");
        return;
      }
      setNewRoomName("");
      setNewRoomDesc("");
      setShowCreateForm(false);
      enterRoom(data.code);
    } catch {
      setLobbyError(
        isBn
          ? "রুম তৈরি করতে ব্যর্থ হয়েছে। ইন্টারনেট চেক করুন।"
          : "Failed to create study room."
      );
    } finally {
      setIsCreatingRoom(false);
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    const sent = sendEvent({
      type: "chat:send",
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
    });
    if (sent) {
      setChatInput("");
    }
  };

  const handleStatusChange = (status: RoomMember["status"]) => {
    setMyStatus(status);
    sendEvent({ type: "presence:status", status });
  };

  const handleShareLibraryNote = (note: StudyNote) => {
    const sent = sendEvent({
      type: "note:share",
      id: `rnote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: note.title,
      subject: note.subject,
      content: note.content,
      attachmentUrl: note.attachmentUrl,
      attachmentName: note.attachmentName,
      attachmentType: note.attachmentType,
      summaryPoints: note.summaryPoints,
    });
    if (sent) {
      showNotice(
        isBn
          ? `"${note.title}" গ্রুপে শেয়ার করা হয়েছে!`
          : `Shared "${note.title}" with the study room!`
      );
    }
  };

  const handleNoteFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2.2 * 1024 * 1024) {
      showNotice(
        isBn
          ? "ফাইল সাইজ ২ মেগাবাইটের কম হতে হবে।"
          : "Attachment must be under 2 MB."
      );
      return;
    }
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isImage = file.type === "image/png" || file.type === "image/jpeg" || file.type === "image/webp";
    if (!isPdf && !isImage) {
      showNotice(
        isBn
          ? "শুধুমাত্র PDF, PNG বা JPG ফাইল যুক্ত করা যাবে।"
          : "Only PDF, PNG, or JPG attachments are allowed."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setNoteAttachmentUrl(String(reader.result || ""));
      setNoteAttachmentName(file.name);
      setNoteAttachmentType(isPdf ? "pdf" : "image");
    };
    reader.readAsDataURL(file);
  };

  const handlePostCustomNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    const sent = sendEvent({
      type: "note:share",
      id: `rnote-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: noteTitle.trim(),
      subject: roomState?.subject || "Mathematics",
      content: noteContent.trim(),
      attachmentUrl: noteAttachmentUrl || undefined,
      attachmentName: noteAttachmentName || undefined,
      attachmentType: noteAttachmentType,
    });
    if (sent) {
      setNoteTitle("");
      setNoteContent("");
      setNoteAttachmentUrl("");
      setNoteAttachmentName("");
      setNoteAttachmentType(undefined);
      setShowNoteComposer(false);
    }
  };

  const handleSaveSharedNoteOffline = async (note: RoomSharedNote) => {
    try {
      await saveStudyNoteOffline({
        id: note.id,
        title: note.title,
        subject: note.subject as StudyNote["subject"],
        content: note.content,
        timestamp: note.timestamp,
        attachmentUrl: note.attachmentUrl,
        attachmentName: note.attachmentName,
        attachmentType: note.attachmentType,
        summaryPoints: note.summaryPoints,
      });
      setSavedOfflineNoteIds((prev) => new Set(prev).add(note.id));
      showNotice(
        isBn
          ? "নোটটি আপনার অফলাইন ভল্টে সেভ হয়েছে!"
          : "Saved shared note to your Offline Vault!"
      );
    } catch {
      showNotice(
        isBn ? "অফলাইনে সেভ করতে সমস্যা হয়েছে।" : "Failed to save note offline."
      );
    }
  };

  const handleStartGroupQuiz = (pack: OfflineQuizPack) => {
    sendEvent({
      type: "quiz:start",
      packId: pack.id,
      titleEn: pack.titleEn,
      titleBn: pack.titleBn,
      questions: pack.questions,
    });
    setRoomSubTab("quiz");
  };

  const handleCopyInviteCode = () => {
    if (!roomState?.code) return;
    navigator.clipboard?.writeText(roomState.code).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCloseRoom = async () => {
    if (!roomState) return;
    try {
      const res = await fetch(`/api/study-rooms/${encodeURIComponent(roomState.code)}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-user-email": myEmail,
        },
        body: JSON.stringify({ requesterEmail: myEmail }),
      });
      if (res.ok) {
        leaveRoom();
      }
    } catch {}
  };

  const statusLabel = (s: RoomMember["status"]) => {
    switch (s) {
      case "focusing":
        return isBn ? "পড়াশোনায় মনোযোগী" : "Focusing";
      case "ready":
        return isBn ? "কুইজের জন্য প্রস্তুত" : "Ready";
      case "break":
        return isBn ? "বিরতিতে" : "On Break";
      case "help":
        return isBn ? "সাহায্য প্রয়োজন" : "Need Help";
    }
  };

  /* ==================== LOBBY VIEW ==================== */
  if (!activeRoomCode || !roomState) {
    return (
      <div className="space-y-6 pb-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="text-xs font-medium text-slate-500">
                {isBn
                  ? "রিয়েল-টাইম গ্রুপ স্টাডি · নোট শেয়ারিং · লাইভ গ্রুপ কুইজ"
                  : "Real-Time Study Groups · Shared Notes · Live Group Quizzes"}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                {isBn
                  ? "পিয়ার-টু-পিয়ার স্টাডি রুম (Study Rooms)"
                  : "Peer-to-Peer Study Rooms"}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {isBn
                  ? "বন্ধুদের সাথে ভার্চুয়াল স্টাডি রুমে যোগ দিন—একসাথে ফোকাস টাইমার চালান, রিয়েল-টাইমে নোট শেয়ার করুন এবং লাইভ গ্রুপ কুইজে প্রতিযোগিতা করুন।"
                  : "Create or join a live study room with classmates to study together on a synchronized timer, exchange notes, and compete in real-time group quizzes."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowCreateForm((p) => !p)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{isBn ? "নতুন রুম তৈরি করুন" : "Create Study Room"}</span>
              </button>
            </div>
          </div>

          {lobbyError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
              {lobbyError}
            </div>
          )}

          {/* Join by 6-Character Room Code Bar */}
          <form
            onSubmit={handleJoinByCode}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 border-t border-slate-100"
          >
            <div className="flex-1">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                maxLength={10}
                placeholder={
                  isBn
                    ? "রুম কোড লিখুন (যেমন: MATH26 বা PREP10)..."
                    : "Enter a room code (e.g. MATH26 or PREP10)..."
                }
                className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono font-bold tracking-wider uppercase text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 outline-hidden"
              />
            </div>
            <button
              type="submit"
              disabled={!joinCodeInput.trim()}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              <span>{isBn ? "কোড দিয়ে প্রবেশ করুন" : "Join Room"}</span>
            </button>
          </form>

          {/* Create Room Expandable Form */}
          {showCreateForm && (
            <form
              onSubmit={handleCreateRoom}
              className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4"
            >
              <h2 className="text-sm font-bold text-slate-900">
                {isBn ? "নতুন ভার্চুয়াল স্টাডি গ্রুপ খুলুন" : "Set Up a New Study Room"}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    {isBn ? "রুমের নাম *" : "Room Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder={
                      isBn ? "যেমন: মাধ্যমিক গণিত প্র্যাকটিস গ্রুপ" : "e.g. HS Calculus Night Revision"
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    {isBn ? "বিষয়" : "Subject"}
                  </label>
                  <select
                    value={newRoomSubject}
                    onChange={(e) => setNewRoomSubject(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 outline-hidden focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="Mathematics">Mathematics / গণিত</option>
                    <option value="Physics & Science">Physics & Science / বিজ্ঞান</option>
                    <option value="Higher Secondary">Higher Secondary / উচ্চ মাধ্যমিক</option>
                    <option value="Polytechnic Diploma">Polytechnic Diploma / ডিপ্লোমা</option>
                    <option value="Govt Job & GK">Govt Job & GK / চাকরির প্রস্তুতি</option>
                    <option value="General Study">General Study / সাধারণ অধ্যয়ন</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">
                  {isBn ? "আলোচনার লক্ষ্য (ঐচ্ছিক)" : "Study Goal (Optional)"}
                </label>
                <input
                  type="text"
                  value={newRoomDesc}
                  onChange={(e) => setNewRoomDesc(e.target.value)}
                  placeholder={
                    isBn
                      ? "আজ কোন অধ্যায় বা কুইজ অনুশীলন করবেন?"
                      : "Which chapter or mock test are you solving together?"
                  }
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 outline-hidden focus:border-indigo-500"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRoomPublic}
                    onChange={(e) => setNewRoomPublic(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>
                    {isBn
                      ? "পাবলিক লিস্টে দেখান (না দিলে শুধুমাত্র কোড দিয়ে জয়েন করা যাবে)"
                      : "Show in public directory (uncheck for private invite-code room)"}
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    {isBn ? "বাতিল" : "Cancel"}
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingRoom || !newRoomName.trim()}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isCreatingRoom
                      ? isBn ? "তৈরি হচ্ছে..." : "Creating..."
                      : isBn ? "রুম তৈরি ও প্রবেশ করুন" : "Create & Enter Room"}
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>

        {/* Active Public Rooms Directory */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {isBn ? "সক্রিয় স্টাডি রুমসমূহ" : "Active Study Rooms"}
              </h2>
              <p className="text-xs text-slate-500">
                {isBn
                  ? "সরাসরি যেকোনো রুমে জয়েন করুন অথবা বন্ধুদের সাথে কোড শেয়ার করুন।"
                  : "Join an open study circle or share your room code with classmates."}
              </p>
            </div>
            <button
              type="button"
              onClick={fetchPublicRooms}
              disabled={isLoadingRooms}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingRooms ? "animate-spin" : ""}`} />
              <span>{isBn ? "রিফ্রেশ" : "Refresh"}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {publicRooms.map((room) => (
              <div
                key={room.code}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {room.subject} ·{" "}
                      <span className="font-mono font-bold text-slate-800">
                        {room.code}
                      </span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      {room.onlineCount} {isBn ? "জন অনলাইন" : "online"}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-950 leading-snug">
                    {room.name}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {room.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {room.notesCount} {isBn ? "টি নোট" : "notes"}
                    {room.hasActiveQuiz && (
                      <>
                        {" · "}
                        <span className="font-sans font-semibold text-indigo-700">
                          {isBn ? "কুইজ চলছে" : "Quiz Live"}
                        </span>
                      </>
                    )}
                    {room.timerRunning && (
                      <>
                        {" · "}
                        <span className="font-sans font-semibold text-teal-700">
                          {isBn ? "ফোকাস টাইমার চালু" : "Timer Running"}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => enterRoom(room.code)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{isBn ? "প্রবেশ করুন" : "Join"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  /* ==================== ACTIVE STUDY ROOM VIEW ==================== */
  const canCloseRoom =
    roomState.hostEmail.toLowerCase() === myEmail || myRole === "Admin";
  const quiz = roomState.activeQuiz;
  const currentQuizQ =
    quiz && quiz.questions[quiz.currentQuestionIndex]
      ? quiz.questions[quiz.currentQuestionIndex]
      : null;
  const myQuizAnswer =
    quiz && quiz.answersByQuestion[quiz.currentQuestionIndex]
      ? quiz.answersByQuestion[quiz.currentQuestionIndex][myEmail]
      : undefined;
  const answeredPeersCount =
    quiz && quiz.answersByQuestion[quiz.currentQuestionIndex]
      ? Object.keys(quiz.answersByQuestion[quiz.currentQuestionIndex]).length
      : 0;

  return (
    <div className="space-y-5 pb-8">
      {/* Active Room Top Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              {wsStatus === "connected" ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{isBn ? "লাইভ সংযুক্ত" : "Live Synced"}</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-600" />
                  <span>
                    {isBn ? "পুনঃসংযোগ হচ্ছে..." : "Reconnecting..."}
                  </span>
                </>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>{roomState.subject}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {roomState.members.length} {isBn ? "জন সক্রিয়" : "active peers"}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-950 truncate">
            {roomState.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyInviteCode}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer"
            title={isBn ? "ইনভাইট কোড কপি করুন" : "Copy room invite code"}
          >
            <span className="text-slate-500 font-semibold">
              {isBn ? "কোড:" : "Code:"}
            </span>
            <span className="font-mono tracking-wider text-indigo-700">
              {roomState.code}
            </span>
            {copiedCode ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-500" />
            )}
          </button>

          {canCloseRoom && (
            <button
              type="button"
              onClick={handleCloseRoom}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isBn ? "রুম বন্ধ করুন" : "Close Room"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={leaveRoom}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isBn ? "বের হন" : "Leave"}</span>
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* Main 2-Zone Room Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT/MAIN ZONE (8 cols): Chat | Shared Notes | Group Quiz */}
        <div className="lg:col-span-8 space-y-4">
          {/* Segmented Room Sub-Tabs */}
          <div
            role="tablist"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 border border-slate-200"
          >
            {[
              {
                id: "chat" as const,
                label: isBn ? "গ্রুপ চ্যাট ও আলোচনা" : "Group Chat",
                count: roomState.messages.length,
                icon: MessageSquare,
              },
              {
                id: "notes" as const,
                label: isBn ? "শেয়ার্ড নোটস" : "Shared Notes",
                count: roomState.sharedNotes.length,
                icon: BookOpen,
              },
              {
                id: "quiz" as const,
                label: isBn ? "গ্রুপ কুইজ" : "Group Quiz",
                count: quiz && quiz.status !== "finished" ? 1 : 0,
                icon: Trophy,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = roomSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setRoomSubTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-950"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span className="font-mono tabular-nums text-[11px] opacity-70">
                      ({tab.count})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: REAL-TIME GROUP CHAT */}
          {roomSubTab === "chat" && (
            <div className="rounded-2xl border border-slate-200 bg-white flex flex-col h-[520px] overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60">
                <span className="text-xs font-bold text-slate-800">
                  {isBn ? "লাইভ স্টাডি আলোচনা" : "Live Group Discussion"}
                </span>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="text-slate-500 font-medium">
                    {isBn ? "আমার স্ট্যাটাস:" : "My status:"}
                  </span>
                  <select
                    value={myStatus}
                    onChange={(e) =>
                      handleStatusChange(e.target.value as RoomMember["status"])
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 cursor-pointer outline-hidden"
                  >
                    <option value="focusing">{statusLabel("focusing")}</option>
                    <option value="ready">{statusLabel("ready")}</option>
                    <option value="help">{statusLabel("help")}</option>
                    <option value="break">{statusLabel("break")}</option>
                  </select>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {roomState.messages.map((msg) => {
                  if (msg.kind === "system") {
                    return (
                      <div
                        key={msg.id}
                        className="text-center text-xs text-slate-500 py-1"
                      >
                        {msg.text}
                      </div>
                    );
                  }
                  const isMine = msg.senderEmail.toLowerCase() === myEmail;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isMine ? "items-end" : "items-start"
                      }`}
                    >
                      <div className="text-[11px] text-slate-500 mb-1 px-1 flex items-center gap-1.5">
                        <span className="font-semibold text-slate-700">
                          {msg.senderName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                          isMine
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-900"
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              {/* Message Input */}
              <form
                onSubmit={handleSendChat}
                className="p-3 border-t border-slate-100 flex items-center gap-2 bg-slate-50/60"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  maxLength={1000}
                  placeholder={
                    isBn
                      ? "বন্ধুদের সাথে প্রশ্ন, সূত্র বা উত্তর শেয়ার করুন..."
                      : "Share a question, formula, or update with your study group..."
                  }
                  className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 outline-hidden focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || wsStatus !== "connected"}
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isBn ? "পাঠান" : "Send"}</span>
                </button>
              </form>
            </div>
          )}

          {/* SUB-TAB 2: SHARED NOTES BOARD */}
          {roomSubTab === "notes" && (
            <div className="space-y-4">
              {/* Quick Share Bar */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      {isBn ? "গ্রুপ নোট বোর্ড" : "Collaborative Shared Notes"}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {isBn
                        ? "নিজের নোট শেয়ার করুন অথবা বন্ধুদের শেয়ার করা নোট অফলাইনে সেভ করে রাখুন।"
                        : "Share notes from your library or post a new summary for everyone in the room."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNoteComposer((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>
                      {isBn ? "নতুন নোট শেয়ার করুন" : "Share a Note"}
                    </span>
                  </button>
                </div>

                {/* 1-Click Share from Personal Study Notes */}
                {notes.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-semibold text-slate-600">
                      {isBn
                        ? "আপনার লাইব্রেরি থেকে এক ক্লিকে শেয়ার করুন:"
                        : "Quick-share from your Study Notes library:"}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {notes.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleShareLibraryNote(n)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-xs font-semibold text-slate-800 transition-colors cursor-pointer max-w-[240px]"
                        >
                          <Share2 className="h-3 w-3 text-indigo-600 shrink-0" />
                          <span className="truncate">{n.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Custom Group Note Composer */}
                {showNoteComposer && (
                  <form
                    onSubmit={handlePostCustomNote}
                    className="pt-3 border-t border-slate-100 space-y-3"
                  >
                    <input
                      type="text"
                      required
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder={
                        isBn ? "নোটের শিরোনাম লিখুন..." : "Note title..."
                      }
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 outline-hidden focus:border-indigo-500"
                    />
                    <textarea
                      required
                      rows={4}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder={
                        isBn
                          ? "সূত্র, সংজ্ঞা বা পরীক্ষার নোট লিখুন..."
                          : "Write formulas, revision points, or chapter summary..."
                      }
                      className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 outline-hidden focus:border-indigo-500 resize-y"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                        <Paperclip className="h-3.5 w-3.5 text-indigo-600" />
                        <span>
                          {noteAttachmentName
                            ? noteAttachmentName
                            : isBn ? "PDF / ছবি যুক্ত করুন (সর্বোচ্চ ২ MB)" : "Attach PDF / Image (max 2MB)"}
                        </span>
                        <input
                          type="file"
                          accept="application/pdf,image/png,image/jpeg,image/webp"
                          onChange={handleNoteFileAttach}
                          className="hidden"
                        />
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowNoteComposer(false)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                          {isBn ? "বাতিল" : "Cancel"}
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                        >
                          {isBn ? "গ্রুপে পোস্ট করুন" : "Post to Room"}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>

              {/* Shared Notes List */}
              {roomState.sharedNotes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2 text-slate-500">
                  <BookOpen className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">
                    {isBn
                      ? "এখনো কোনো নোট শেয়ার করা হয়নি"
                      : "No notes shared in this room yet"}
                  </p>
                  <p className="text-xs">
                    {isBn
                      ? "প্রথম নোটটি শেয়ার করে বন্ধুদের সাথে পড়াশোনা শুরু করুন।"
                      : "Share a note from your library or write a quick formula sheet above."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {roomState.sharedNotes.map((note) => {
                    const isSavedOffline = savedOfflineNoteIds.has(note.id);
                    const canDelete =
                      note.sharedByEmail.toLowerCase() === myEmail ||
                      roomState.hostEmail.toLowerCase() === myEmail ||
                      myRole === "Admin";
                    return (
                      <article
                        key={note.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
                          <div className="space-y-1 min-w-0">
                            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                              <span>{note.subject}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {isBn ? "শেয়ার করেছেন:" : "Shared by"}{" "}
                                <strong className="text-slate-700">
                                  {note.sharedByName}
                                </strong>
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-slate-950">
                              {note.title}
                            </h3>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleSaveSharedNoteOffline(note)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                                isSavedOffline
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                              }`}
                            >
                              {isSavedOffline ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <DownloadCloud className="h-3.5 w-3.5 text-indigo-600" />
                              )}
                              <span>
                                {isSavedOffline
                                  ? isBn ? "অফলাইনে সেভড" : "Saved Offline"
                                  : isBn ? "অফলাইন সেভ" : "Save Offline"}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                exportStudyNoteToPdf(
                                  {
                                    id: note.id,
                                    title: note.title,
                                    subject: note.subject as StudyNote["subject"],
                                    content: note.content,
                                    timestamp: note.timestamp,
                                    summaryPoints: note.summaryPoints,
                                  },
                                  lang,
                                  note.subject
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              <FileDown className="h-3.5 w-3.5 text-teal-600" />
                              <span>PDF</span>
                            </button>

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() =>
                                  sendEvent({ type: "note:delete", noteId: note.id })
                                }
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title={isBn ? "নোট মুছুন" : "Delete Note"}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                          {note.content}
                        </p>

                        {note.attachmentUrl && note.attachmentType === "image" && (
                          <img
                            src={note.attachmentUrl}
                            alt={note.attachmentName || note.title}
                            className="w-full max-h-80 object-contain rounded-xl border border-slate-200 bg-slate-50"
                          />
                        )}

                        {note.attachmentUrl && note.attachmentType === "pdf" && (
                          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-700 truncate">
                              {note.attachmentName || "Attached PDF"}
                            </span>
                            <a
                              href={note.attachmentUrl}
                              download={note.attachmentName || `${note.title}.pdf`}
                              className="font-bold text-indigo-600 hover:underline shrink-0"
                            >
                              {isBn ? "PDF ডাউনলোড" : "Download PDF"}
                            </a>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 3: LIVE MULTIPLAYER GROUP QUIZ */}
          {roomSubTab === "quiz" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
              {quiz && quiz.status !== "finished" && currentQuizQ ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <div className="text-xs text-slate-500 flex items-center gap-2">
                        <span>{isBn ? "লাইভ গ্রুপ কুইজ" : "Live Group Quiz"}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {isBn
                            ? `প্রশ্ন ${quiz.currentQuestionIndex + 1} / ${quiz.questions.length}`
                            : `Question ${quiz.currentQuestionIndex + 1} of ${quiz.questions.length}`}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-slate-950 mt-0.5">
                        {isBn ? quiz.titleBn : quiz.titleEn}
                      </h2>
                    </div>

                    <div className="text-xs font-mono tabular-nums text-slate-600">
                      {answeredPeersCount} / {Math.max(1, roomState.members.length)}{" "}
                      {isBn ? "জন উত্তর দিয়েছেন" : "answered"}
                    </div>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {isBn ? currentQuizQ.questionBn : currentQuizQ.questionEn}
                  </h3>

                  <div className="grid grid-cols-1 gap-2.5">
                    {(isBn ? currentQuizQ.optionsBn : currentQuizQ.optionsEn).map(
                      (opt, idx) => {
                        const isPicked = myQuizAnswer?.selectedIndex === idx;
                        const isCorrect = idx === currentQuizQ.correctIndex;
                        const isRevealed = quiz.status === "revealed";

                        let btnClass =
                          "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 text-slate-800";
                        if (isRevealed) {
                          if (isCorrect) {
                            btnClass = "border-emerald-500 bg-emerald-50 text-emerald-950";
                          } else if (isPicked) {
                            btnClass = "border-rose-500 bg-rose-50 text-rose-950";
                          } else {
                            btnClass = "border-slate-200 bg-slate-50 text-slate-400";
                          }
                        } else if (isPicked) {
                          btnClass = "border-indigo-600 bg-indigo-50 text-indigo-950";
                        }

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={!!myQuizAnswer || isRevealed}
                            onClick={() =>
                              sendEvent({
                                type: "quiz:answer",
                                questionIndex: quiz.currentQuestionIndex,
                                selectedIndex: idx,
                              })
                            }
                            className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${btnClass}`}
                          >
                            <span>
                              <span className="font-mono mr-2 opacity-60">
                                {String.fromCharCode(65 + idx)}.
                              </span>
                              {opt}
                            </span>
                            {isRevealed && isCorrect && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            )}
                            {isRevealed && isPicked && !isCorrect && (
                              <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                            )}
                          </button>
                        );
                      }
                    )}
                  </div>

                  {quiz.status === "revealed" ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <div className="text-xs font-bold text-slate-700">
                        {isBn ? "সঠিক উত্তরের ব্যাখ্যা:" : "Explanation:"}
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {isBn ? currentQuizQ.explanationBn : currentQuizQ.explanationEn}
                      </p>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => sendEvent({ type: "quiz:next" })}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                        >
                          <span>
                            {quiz.currentQuestionIndex + 1 < quiz.questions.length
                              ? isBn ? "পরবর্তী প্রশ্ন" : "Next Question"
                              : isBn ? "চূড়ান্ত লিডারবোর্ড দেখুন" : "Finish & View Podium"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-slate-500">
                        {myQuizAnswer
                          ? isBn
                            ? "আপনার উত্তর লক হয়েছে! অন্য বন্ধুদের উত্তরের জন্য অপেক্ষা করুন বা উত্তর দেখুন।"
                            : "Answer locked! Waiting for peers or reveal answer."
                          : isBn
                          ? "দ্রুত সঠিক উত্তর দিলে বোনাস পয়েন্ট পাবেন!"
                          : "Faster correct answers earn speed bonus points!"}
                      </span>
                      <button
                        type="button"
                        onClick={() => sendEvent({ type: "quiz:reveal" })}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer"
                      >
                        {isBn ? "উত্তর দেখুন" : "Reveal Answer"}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-5">
                  {quiz && quiz.status === "finished" && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                          <Trophy className="h-4 w-4 text-emerald-700" />
                          <span>
                            {isBn
                              ? `গ্রুপ কুইজ সম্পন্ন: ${quiz.titleBn}`
                              : `Group Quiz Finished: ${quiz.titleEn}`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => sendEvent({ type: "quiz:close" })}
                          className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
                        >
                          {isBn ? "বন্ধ করুন" : "Dismiss"}
                        </button>
                      </div>
                      <div className="divide-y divide-emerald-200/70">
                        {quiz.leaderboard.map((p, idx) => (
                          <div
                            key={p.email}
                            className="py-2 flex items-center justify-between text-xs"
                          >
                            <span className="font-bold text-slate-900">
                              #{idx + 1} · {p.name}
                            </span>
                            <span className="font-mono tabular-nums font-bold text-emerald-800">
                              {p.score} pts ({p.correctCount}/{quiz.questions.length})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-slate-950">
                      {isBn
                        ? "বন্ধুদের সাথে লাইভ গ্রুপ কুইজ শুরু করুন"
                        : "Launch a Live Group Quiz"}
                    </h2>
                    <p className="text-xs text-slate-600">
                      {isBn
                        ? "যেকোনো একটি কুইজ প্যাক বাছাই করলে রুমের সবার স্ক্রিনে একসাথে প্রশ্ন শুরু হয়ে যাবে।"
                        : "Pick a topic pack below—questions and live scores sync simultaneously for everyone in the room."}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {BUILTIN_QUIZ_PACKS.map((pack) => (
                      <div
                        key={pack.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500">
                            {isBn ? pack.subjectBn : pack.subjectEn} ·{" "}
                            <span className="font-mono tabular-nums">
                              {pack.questions.length} Qs
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {isBn ? pack.titleBn : pack.titleEn}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleStartGroupQuiz(pack)}
                          disabled={wsStatus !== "connected"}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>{isBn ? "কুইজ শুরু করুন" : "Start Group Quiz"}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT SIDE RAIL (4 cols): Synchronized Timer + Online Peers + Live Leaderboard */}
        <div className="lg:col-span-4 space-y-4">
          {/* Synchronized Group Pomodoro Study Timer */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Clock className="h-4 w-4 text-indigo-600" />
                <span>
                  {isBn ? "সিঙ্কড গ্রুপ স্টাডি টাইমার" : "Synced Study Timer"}
                </span>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {roomState.timer.mode === "focus"
                  ? isBn ? "ফোকাস" : "Focus"
                  : isBn ? "বিরতি" : "Break"}
              </span>
            </div>

            <div className="py-3 text-center rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-4xl font-bold font-mono tabular-nums tracking-tight text-slate-950">
                {formatTimerClock(displaySeconds)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {roomState.timer.isRunning
                  ? isBn
                    ? `সবাই একসাথে পড়ছে · ${roomState.timer.updatedBy}`
                    : `Running for all peers · ${roomState.timer.updatedBy}`
                  : isBn
                  ? "শুরু করতে Play চাপুন"
                  : "Press Start to sync with everyone"}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {roomState.timer.isRunning ? (
                <button
                  type="button"
                  onClick={() =>
                    sendEvent({ type: "timer:control", action: "pause" })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Pause className="h-3.5 w-3.5" />
                  <span>{isBn ? "বিরতি দিন" : "Pause"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    sendEvent({ type: "timer:control", action: "start" })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{isBn ? "শুরু করুন" : "Start"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  sendEvent({
                    type: "timer:control",
                    action: "reset",
                    mode: roomState.timer.mode,
                    minutes: Math.round(roomState.timer.durationSeconds / 60),
                  })
                }
                className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                title={isBn ? "রিসেট" : "Reset"}
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {[
                { label: "25m Focus", mode: "focus", minutes: 25 },
                { label: "50m Deep", mode: "focus", minutes: 50 },
                { label: "5m Break", mode: "break", minutes: 5 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    sendEvent({
                      type: "timer:control",
                      action: "reset",
                      mode: preset.mode,
                      minutes: preset.minutes,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 whitespace-nowrap cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Group Quiz Leaderboard (when a quiz exists) */}
          {quiz && quiz.leaderboard.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Trophy className="h-4 w-4 text-amber-600" />
                  <span>{isBn ? "লাইভ কুইজ স্কোরবোর্ড" : "Live Quiz Scores"}</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {quiz.leaderboard.length}
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {quiz.leaderboard.map((player, idx) => (
                  <div
                    key={player.email}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono tabular-nums font-bold text-slate-400 w-4">
                        {idx + 1}.
                      </span>
                      <span className="font-semibold text-slate-900 truncate">
                        {player.name}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-indigo-700 shrink-0">
                      {player.score} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Online Peers List */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Users className="h-4 w-4 text-teal-600" />
                <span>{isBn ? "অনলাইন বন্ধুরা" : "Study Peers Online"}</span>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {roomState.members.length}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {roomState.members.map((member) => (
                <div
                  key={member.email}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-sm shrink-0 overflow-hidden">
                      {member.avatarUrl &&
                      (member.avatarUrl.startsWith("http") ||
                        member.avatarUrl.startsWith("data:image")) ? (
                        <img
                          src={member.avatarUrl}
                          alt={member.name}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        member.avatarUrl || "🎓"
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {member.name}
                        {member.email.toLowerCase() === myEmail && (
                          <span className="text-slate-400 font-normal">
                            {" "}
                            ({isBn ? "আপনি" : "You"})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {statusLabel(member.status)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
