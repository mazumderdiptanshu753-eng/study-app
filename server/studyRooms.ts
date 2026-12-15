import fs from "fs";
import path from "path";
import crypto from "crypto";
import type { IncomingMessage, Server as HttpServer } from "http";
import type { Express, Request, Response } from "express";
import { WebSocketServer, WebSocket } from "ws";

export interface RoomMember {
  email: string;
  name: string;
  avatarUrl?: string;
  role: "Admin" | "Student";
  status: "focusing" | "ready" | "break" | "help";
  joinedAt: string;
}

export interface RoomChatMessage {
  id: string;
  senderEmail: string;
  senderName: string;
  avatarUrl?: string;
  text: string;
  timestamp: string;
  kind?: "chat" | "system";
}

export interface RoomSharedNote {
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

export interface RoomTimerState {
  mode: "focus" | "break";
  durationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  endsAt: number | null;
  updatedBy: string;
}

export interface RoomQuizQuestion {
  id: string;
  questionEn: string;
  questionBn: string;
  optionsEn: string[];
  optionsBn: string[];
  correctIndex: number;
  explanationEn: string;
  explanationBn: string;
}

export interface RoomQuizPlayerScore {
  email: string;
  name: string;
  avatarUrl?: string;
  score: number;
  correctCount: number;
  answeredCount: number;
}

export interface RoomQuizState {
  id: string;
  packId: string;
  titleEn: string;
  titleBn: string;
  startedBy: string;
  status: "active" | "revealed" | "finished";
  currentQuestionIndex: number;
  questionStartedAt: number;
  questions: RoomQuizQuestion[];
  // Map of questionIndex -> { [userEmail]: { selectedIndex, isCorrect, points } }
  answersByQuestion: Record<
    number,
    Record<string, { selectedIndex: number; isCorrect: boolean; points: number }>
  >;
  leaderboard: RoomQuizPlayerScore[];
}

export interface StudyRoom {
  code: string;
  name: string;
  subject: string;
  description: string;
  isPublic: boolean;
  hostEmail: string;
  hostName: string;
  createdAt: string;
  messages: RoomChatMessage[];
  sharedNotes: RoomSharedNote[];
  timer: RoomTimerState;
  activeQuiz: RoomQuizState | null;
}

interface PeerConnection {
  ws: WebSocket;
  roomCode: string;
  member: RoomMember;
  isAlive: boolean;
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const ROOMS_FILE = path.resolve(DATA_DIR, "study-rooms.json");

const ROOM_CODE_REGEX = /^[A-Z0-9]{4,10}$/;
const ALLOWED_ATTACHMENT_PREFIXES = [
  "data:application/pdf;base64,",
  "data:image/png;base64,",
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
  "data:image/webp;base64,",
];

const PERMANENT_ADMIN_EMAILS = ["mazumderdiptanshu753@gmail.com"];

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== "string") return "";
  return input.trim().slice(0, maxLen);
}

function isSafeAttachmentUrl(url: unknown): string | undefined {
  if (typeof url !== "string" || !url.trim()) return undefined;
  const trimmed = url.trim();
  if (trimmed.length > 3_500_000) return undefined;
  if (ALLOWED_ATTACHMENT_PREFIXES.some((prefix) => trimmed.startsWith(prefix))) {
    return trimmed;
  }
  return undefined;
}

function generateRoomCode(existing: Map<string, StudyRoom>): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = "";
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += chars[bytes[i] % chars.length];
    }
    if (!existing.has(code)) return code;
  }
  return `RM${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function defaultTimer(): RoomTimerState {
  return {
    mode: "focus",
    durationSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    isRunning: false,
    endsAt: null,
    updatedBy: "System",
  };
}

function createInitialSeedRooms(): StudyRoom[] {
  const now = new Date().toISOString();
  return [
    {
      code: "MATH26",
      name: "Mathematics & Board Exam Lounge",
      subject: "Mathematics",
      description:
        "Group study room for Class 9–12 algebra, calculus, geometry, and daily quiz battles.",
      isPublic: true,
      hostEmail: "mazumderdiptanshu753@gmail.com",
      hostName: "Study Hub Desk",
      createdAt: now,
      messages: [
        {
          id: "sys-welcome-math26",
          senderEmail: "system@studyhub",
          senderName: "Study Room",
          text: "Welcome to Mathematics & Board Exam Lounge! Share notes, start the synchronized focus timer, or launch a group quiz together.",
          timestamp: now,
          kind: "system",
        },
      ],
      sharedNotes: [],
      timer: defaultTimer(),
      activeQuiz: null,
    },
    {
      code: "PREP10",
      name: "Competitive & Science Study Circle",
      subject: "Science & GK",
      description:
        "Practice physics, quantitative aptitude, and competitive GK quizzes live with friends.",
      isPublic: true,
      hostEmail: "mazumderdiptanshu753@gmail.com",
      hostName: "Study Hub Desk",
      createdAt: now,
      messages: [
        {
          id: "sys-welcome-prep10",
          senderEmail: "system@studyhub",
          senderName: "Study Room",
          text: "Welcome! Invite your classmates with room code PREP10 to study together.",
          timestamp: now,
          kind: "system",
        },
      ],
      sharedNotes: [],
      timer: defaultTimer(),
      activeQuiz: null,
    },
  ];
}

class StudyRoomManager {
  private rooms = new Map<string, StudyRoom>();
  private peersByRoom = new Map<string, Set<PeerConnection>>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.loadRooms();
  }

  private loadRooms() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(ROOMS_FILE)) {
        const raw = JSON.parse(fs.readFileSync(ROOMS_FILE, "utf8"));
        if (Array.isArray(raw) && raw.length > 0) {
          for (const room of raw) {
            if (room && typeof room.code === "string") {
              this.rooms.set(room.code.toUpperCase(), {
                ...room,
                code: room.code.toUpperCase(),
                messages: Array.isArray(room.messages) ? room.messages.slice(-150) : [],
                sharedNotes: Array.isArray(room.sharedNotes) ? room.sharedNotes.slice(-60) : [],
                timer: room.timer || defaultTimer(),
                activeQuiz: room.activeQuiz || null,
              });
            }
          }
          return;
        }
      }
    } catch (err) {
      console.error("[StudyRooms] Failed loading persisted rooms:", err);
    }

    for (const seed of createInitialSeedRooms()) {
      this.rooms.set(seed.code, seed);
    }
    this.schedulePersist();
  }

  private schedulePersist() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      try {
        if (!ROOMS_FILE.startsWith(DATA_DIR + path.sep)) return;
        const snapshot = Array.from(this.rooms.values()).map((r) => ({
          ...r,
          messages: r.messages.slice(-150),
          sharedNotes: r.sharedNotes.slice(-60),
        }));
        fs.writeFileSync(ROOMS_FILE, JSON.stringify(snapshot, null, 2), "utf8");
      } catch (err) {
        console.error("[StudyRooms] Failed persisting rooms:", err);
      }
    }, 400);
  }

  private getOnlineMembers(code: string): RoomMember[] {
    const peers = this.peersByRoom.get(code);
    if (!peers) return [];
    const unique = new Map<string, RoomMember>();
    for (const p of peers) {
      unique.set(p.member.email.toLowerCase(), p.member);
    }
    return Array.from(unique.values());
  }

  private computeLiveTimer(timer: RoomTimerState): RoomTimerState {
    if (!timer.isRunning || !timer.endsAt) {
      return timer;
    }
    const remaining = Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
    if (remaining === 0) {
      return {
        ...timer,
        remainingSeconds: 0,
        isRunning: false,
        endsAt: null,
      };
    }
    return {
      ...timer,
      remainingSeconds: remaining,
    };
  }

  private buildPublicRoomSummary(room: StudyRoom) {
    const members = this.getOnlineMembers(room.code);
    const liveTimer = this.computeLiveTimer(room.timer);
    return {
      code: room.code,
      name: room.name,
      subject: room.subject,
      description: room.description,
      isPublic: room.isPublic,
      hostName: room.hostName,
      hostEmail: room.hostEmail,
      createdAt: room.createdAt,
      onlineCount: members.length,
      notesCount: room.sharedNotes.length,
      hasActiveQuiz: !!room.activeQuiz && room.activeQuiz.status !== "finished",
      timerRunning: liveTimer.isRunning,
      timerMode: liveTimer.mode,
    };
  }

  private serializeRoomState(room: StudyRoom) {
    const liveTimer = this.computeLiveTimer(room.timer);
    room.timer = liveTimer;
    return {
      code: room.code,
      name: room.name,
      subject: room.subject,
      description: room.description,
      isPublic: room.isPublic,
      hostEmail: room.hostEmail,
      hostName: room.hostName,
      createdAt: room.createdAt,
      members: this.getOnlineMembers(room.code),
      messages: room.messages.slice(-100),
      sharedNotes: room.sharedNotes,
      timer: liveTimer,
      activeQuiz: room.activeQuiz,
    };
  }

  private broadcast(code: string, payload: Record<string, unknown>) {
    const peers = this.peersByRoom.get(code);
    if (!peers || peers.size === 0) return;
    const raw = JSON.stringify(payload);
    for (const peer of peers) {
      if (peer.ws.readyState === WebSocket.OPEN) {
        try {
          peer.ws.send(raw);
        } catch {
          // Socket will be cleaned up by heartbeat/close
        }
      }
    }
  }

  public listPublicRooms() {
    return Array.from(this.rooms.values())
      .filter((r) => r.isPublic)
      .sort((a, b) => {
        const diff = this.getOnlineMembers(b.code).length - this.getOnlineMembers(a.code).length;
        if (diff !== 0) return diff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .map((r) => this.buildPublicRoomSummary(r));
  }

  public getRoomSummary(code: string) {
    const room = this.rooms.get(code.trim().toUpperCase());
    if (!room) return null;
    return this.buildPublicRoomSummary(room);
  }

  public createRoom(input: {
    name: string;
    subject: string;
    description?: string;
    isPublic?: boolean;
    hostEmail: string;
    hostName: string;
  }) {
    const name = sanitizeText(input.name, 80);
    const subject = sanitizeText(input.subject, 50) || "Mathematics";
    const description = sanitizeText(input.description || "", 240);
    const hostEmail = sanitizeText(input.hostEmail, 120).toLowerCase();
    const hostName = sanitizeText(input.hostName, 80) || "Student";

    if (!name || name.length < 2) {
      throw new Error("Room name must be at least 2 characters.");
    }
    if (!hostEmail) {
      throw new Error("Signed-in user email is required.");
    }

    const code = generateRoomCode(this.rooms);
    const now = new Date().toISOString();
    const room: StudyRoom = {
      code,
      name,
      subject,
      description:
        description ||
        `Peer study group for ${subject}. Share notes and play quizzes together.`,
      isPublic: input.isPublic !== false,
      hostEmail,
      hostName,
      createdAt: now,
      messages: [
        {
          id: `sys-created-${Date.now()}`,
          senderEmail: "system@studyhub",
          senderName: "Study Room",
          text: `${hostName} created this Study Room. Share code ${code} with friends to study together!`,
          timestamp: now,
          kind: "system",
        },
      ],
      sharedNotes: [],
      timer: defaultTimer(),
      activeQuiz: null,
    };

    this.rooms.set(code, room);
    this.schedulePersist();
    return this.buildPublicRoomSummary(room);
  }

  public deleteRoom(code: string, requesterEmail: string): boolean {
    const upper = code.trim().toUpperCase();
    const room = this.rooms.get(upper);
    if (!room) return false;

    const cleanEmail = requesterEmail.trim().toLowerCase();
    const isAllowed =
      room.hostEmail.toLowerCase() === cleanEmail ||
      PERMANENT_ADMIN_EMAILS.includes(cleanEmail);
    if (!isAllowed) return false;

    this.broadcast(upper, {
      type: "room:closed",
      message: "This study room was closed by the host.",
    });

    const peers = this.peersByRoom.get(upper);
    if (peers) {
      for (const peer of peers) {
        try {
          peer.ws.close(1000, "Room closed");
        } catch {}
      }
      this.peersByRoom.delete(upper);
    }

    this.rooms.delete(upper);
    this.schedulePersist();
    return true;
  }

  public handleConnection(ws: WebSocket, req: IncomingMessage) {
    const reqUrl = new URL(req.url || "/ws/study-rooms", "http://localhost");
    const rawCode = (reqUrl.searchParams.get("code") || "").trim().toUpperCase();
    const email = sanitizeText(reqUrl.searchParams.get("email") || "", 120).toLowerCase();
    const name = sanitizeText(reqUrl.searchParams.get("name") || "Student", 80) || "Student";
    const avatarUrl = sanitizeText(reqUrl.searchParams.get("avatar") || "🎓", 200);
    const role = reqUrl.searchParams.get("role") === "Admin" ? "Admin" : "Student";

    if (!ROOM_CODE_REGEX.test(rawCode) || !email) {
      ws.send(JSON.stringify({ type: "error", message: "Invalid room code or user profile." }));
      ws.close(1008, "Invalid params");
      return;
    }

    const room = this.rooms.get(rawCode);
    if (!room) {
      ws.send(JSON.stringify({ type: "error", message: "Study room not found. Check the room code." }));
      ws.close(1008, "Room not found");
      return;
    }

    const peer: PeerConnection = {
      ws,
      roomCode: rawCode,
      isAlive: true,
      member: {
        email,
        name,
        avatarUrl,
        role,
        status: "focusing",
        joinedAt: new Date().toISOString(),
      },
    };

    if (!this.peersByRoom.has(rawCode)) {
      this.peersByRoom.set(rawCode, new Set());
    }
    this.peersByRoom.get(rawCode)!.add(peer);

    // Send full initial authoritative room state to connecting client
    ws.send(
      JSON.stringify({
        type: "room:sync",
        room: this.serializeRoomState(room),
      })
    );

    // Broadcast updated presence to everyone in the room
    this.broadcast(rawCode, {
      type: "presence:updated",
      members: this.getOnlineMembers(rawCode),
    });

    ws.on("pong", () => {
      peer.isAlive = true;
    });

    ws.on("message", (rawData) => {
      try {
        const text = typeof rawData === "string" ? rawData : rawData.toString("utf8");
        if (text.length > 4_000_000) return;
        const msg = JSON.parse(text);
        this.handleClientEvent(peer, room, msg);
      } catch {
        // Ignore malformed frame
      }
    });

    ws.on("close", () => {
      const set = this.peersByRoom.get(rawCode);
      if (set) {
        set.delete(peer);
        if (set.size === 0) {
          this.peersByRoom.delete(rawCode);
        }
      }
      this.broadcast(rawCode, {
        type: "presence:updated",
        members: this.getOnlineMembers(rawCode),
      });
    });
  }

  private handleClientEvent(peer: PeerConnection, room: StudyRoom, event: any) {
    if (!event || typeof event.type !== "string") return;

    switch (event.type) {
      case "ping": {
        if (peer.ws.readyState === WebSocket.OPEN) {
          peer.ws.send(JSON.stringify({ type: "pong" }));
        }
        return;
      }

      case "presence:status": {
        const allowedStatuses = ["focusing", "ready", "break", "help"] as const;
        if (allowedStatuses.includes(event.status)) {
          peer.member.status = event.status;
          this.broadcast(room.code, {
            type: "presence:updated",
            members: this.getOnlineMembers(room.code),
          });
        }
        return;
      }

      case "chat:send": {
        const text = sanitizeText(event.text, 1000);
        if (!text) return;
        const id =
          sanitizeText(event.id, 64) ||
          `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        // Idempotency guard against duplicate message IDs
        if (room.messages.some((m) => m.id === id)) return;

        const message: RoomChatMessage = {
          id,
          senderEmail: peer.member.email,
          senderName: peer.member.name,
          avatarUrl: peer.member.avatarUrl,
          text,
          timestamp: new Date().toISOString(),
          kind: "chat",
        };
        room.messages.push(message);
        if (room.messages.length > 150) {
          room.messages = room.messages.slice(-150);
        }
        this.schedulePersist();
        this.broadcast(room.code, { type: "chat:message", message });
        return;
      }

      case "note:share": {
        const title = sanitizeText(event.title, 140);
        const content = sanitizeText(event.content, 20000);
        const subject = sanitizeText(event.subject, 60) || room.subject;
        if (!title || !content) return;

        const id =
          sanitizeText(event.id, 64) ||
          `rnote-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        if (room.sharedNotes.some((n) => n.id === id)) return;

        const safeUrl = isSafeAttachmentUrl(event.attachmentUrl);
        const attachmentType =
          safeUrl && (event.attachmentType === "pdf" || event.attachmentType === "image")
            ? event.attachmentType
            : undefined;
        const summaryPoints = Array.isArray(event.summaryPoints)
          ? event.summaryPoints
              .filter((p: unknown): p is string => typeof p === "string")
              .slice(0, 10)
              .map((p: string) => p.slice(0, 300))
          : undefined;

        const sharedNote: RoomSharedNote = {
          id,
          title,
          subject,
          content,
          sharedByEmail: peer.member.email,
          sharedByName: peer.member.name,
          timestamp: new Date().toISOString(),
          attachmentUrl: safeUrl,
          attachmentName: safeUrl ? sanitizeText(event.attachmentName, 120) : undefined,
          attachmentType,
          summaryPoints,
        };

        room.sharedNotes.unshift(sharedNote);
        if (room.sharedNotes.length > 60) {
          room.sharedNotes = room.sharedNotes.slice(0, 60);
        }

        const sysMsg: RoomChatMessage = {
          id: `sys-note-${id}`,
          senderEmail: "system@studyhub",
          senderName: "Study Room",
          text: `${peer.member.name} shared a note: "${title}"`,
          timestamp: new Date().toISOString(),
          kind: "system",
        };
        room.messages.push(sysMsg);

        this.schedulePersist();
        this.broadcast(room.code, { type: "note:shared", note: sharedNote });
        this.broadcast(room.code, { type: "chat:message", message: sysMsg });
        return;
      }

      case "note:delete": {
        const noteId = sanitizeText(event.noteId, 64);
        if (!noteId) return;
        const target = room.sharedNotes.find((n) => n.id === noteId);
        if (!target) return;

        const canDelete =
          target.sharedByEmail.toLowerCase() === peer.member.email.toLowerCase() ||
          room.hostEmail.toLowerCase() === peer.member.email.toLowerCase() ||
          peer.member.role === "Admin";
        if (!canDelete) return;

        room.sharedNotes = room.sharedNotes.filter((n) => n.id !== noteId);
        this.schedulePersist();
        this.broadcast(room.code, { type: "note:deleted", noteId });
        return;
      }

      case "timer:control": {
        const action = event.action;
        const live = this.computeLiveTimer(room.timer);

        if (action === "start") {
          const seconds = live.remainingSeconds > 0 ? live.remainingSeconds : live.durationSeconds;
          room.timer = {
            ...live,
            remainingSeconds: seconds,
            isRunning: true,
            endsAt: Date.now() + seconds * 1000,
            updatedBy: peer.member.name,
          };
        } else if (action === "pause") {
          room.timer = {
            ...live,
            isRunning: false,
            endsAt: null,
            updatedBy: peer.member.name,
          };
        } else if (action === "reset") {
          const mode = event.mode === "break" ? "break" : "focus";
          const requestedMinutes = Number(event.minutes);
          const safeMinutes =
            Number.isFinite(requestedMinutes) && requestedMinutes >= 1 && requestedMinutes <= 120
              ? Math.floor(requestedMinutes)
              : mode === "break"
              ? 5
              : 25;
          const sec = safeMinutes * 60;
          room.timer = {
            mode,
            durationSeconds: sec,
            remainingSeconds: sec,
            isRunning: false,
            endsAt: null,
            updatedBy: peer.member.name,
          };
        } else {
          return;
        }

        this.schedulePersist();
        this.broadcast(room.code, { type: "timer:updated", timer: room.timer });
        return;
      }

      case "quiz:start": {
        const titleEn = sanitizeText(event.titleEn, 120) || "Group Study Quiz";
        const titleBn = sanitizeText(event.titleBn, 120) || titleEn;
        const packId = sanitizeText(event.packId, 64) || `custom-${Date.now()}`;

        if (!Array.isArray(event.questions) || event.questions.length === 0) return;

        const cleanQuestions: RoomQuizQuestion[] = event.questions
          .slice(0, 15)
          .map((q: any, i: number) => ({
            id: sanitizeText(q?.id, 64) || `rq-${i + 1}`,
            questionEn: sanitizeText(q?.questionEn || q?.questionBn, 400),
            questionBn: sanitizeText(q?.questionBn || q?.questionEn, 400),
            optionsEn: Array.isArray(q?.optionsEn)
              ? q.optionsEn.slice(0, 4).map((o: unknown) => sanitizeText(o, 180))
              : [],
            optionsBn: Array.isArray(q?.optionsBn)
              ? q.optionsBn.slice(0, 4).map((o: unknown) => sanitizeText(o, 180))
              : [],
            correctIndex:
              typeof q?.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex <= 3
                ? q.correctIndex
                : 0,
            explanationEn: sanitizeText(q?.explanationEn || "", 400),
            explanationBn: sanitizeText(q?.explanationBn || q?.explanationEn || "", 400),
          }))
          .filter(
            (q: RoomQuizQuestion) =>
              q.questionEn && q.optionsEn.length >= 2
          );

        if (cleanQuestions.length === 0) return;

        const members = this.getOnlineMembers(room.code);
        const quizState: RoomQuizState = {
          id: `quiz-${Date.now()}`,
          packId,
          titleEn,
          titleBn,
          startedBy: peer.member.name,
          status: "active",
          currentQuestionIndex: 0,
          questionStartedAt: Date.now(),
          questions: cleanQuestions,
          answersByQuestion: {},
          leaderboard: members.map((m) => ({
            email: m.email,
            name: m.name,
            avatarUrl: m.avatarUrl,
            score: 0,
            correctCount: 0,
            answeredCount: 0,
          })),
        };

        room.activeQuiz = quizState;
        const sysMsg: RoomChatMessage = {
          id: `sys-quiz-${quizState.id}`,
          senderEmail: "system@studyhub",
          senderName: "Study Room",
          text: `${peer.member.name} launched a live Group Quiz: "${titleEn}" (${cleanQuestions.length} questions)!`,
          timestamp: new Date().toISOString(),
          kind: "system",
        };
        room.messages.push(sysMsg);

        this.schedulePersist();
        this.broadcast(room.code, { type: "quiz:updated", quiz: room.activeQuiz });
        this.broadcast(room.code, { type: "chat:message", message: sysMsg });
        return;
      }

      case "quiz:answer": {
        const quiz = room.activeQuiz;
        if (!quiz || quiz.status !== "active") return;
        const qIdx = quiz.currentQuestionIndex;
        if (typeof event.questionIndex === "number" && event.questionIndex !== qIdx) return;

        const selectedIndex = Number(event.selectedIndex);
        if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex > 3) return;

        if (!quiz.answersByQuestion[qIdx]) {
          quiz.answersByQuestion[qIdx] = {};
        }

        const voterKey = peer.member.email.toLowerCase();
        // Server-authoritative idempotency: prevent double answering
        if (quiz.answersByQuestion[qIdx][voterKey]) return;

        const currentQ = quiz.questions[qIdx];
        if (!currentQ) return;

        const isCorrect = selectedIndex === currentQ.correctIndex;
        const elapsedSec = Math.max(0, (Date.now() - quiz.questionStartedAt) / 1000);
        const speedBonus = isCorrect ? Math.max(0, Math.round(50 - elapsedSec * 2)) : 0;
        const points = isCorrect ? 100 + speedBonus : 0;

        quiz.answersByQuestion[qIdx][voterKey] = {
          selectedIndex,
          isCorrect,
          points,
        };

        let player = quiz.leaderboard.find((p) => p.email.toLowerCase() === voterKey);
        if (!player) {
          player = {
            email: peer.member.email,
            name: peer.member.name,
            avatarUrl: peer.member.avatarUrl,
            score: 0,
            correctCount: 0,
            answeredCount: 0,
          };
          quiz.leaderboard.push(player);
        }
        player.score += points;
        player.answeredCount += 1;
        if (isCorrect) player.correctCount += 1;
        quiz.leaderboard.sort((a, b) => b.score - a.score);

        // If all currently online peers answered, auto-reveal the answer
        const onlineCount = Math.max(1, this.getOnlineMembers(room.code).length);
        const answeredCount = Object.keys(quiz.answersByQuestion[qIdx]).length;
        if (answeredCount >= onlineCount) {
          quiz.status = "revealed";
        }

        this.schedulePersist();
        this.broadcast(room.code, { type: "quiz:updated", quiz });
        return;
      }

      case "quiz:reveal": {
        const quiz = room.activeQuiz;
        if (!quiz || quiz.status !== "active") return;
        quiz.status = "revealed";
        this.schedulePersist();
        this.broadcast(room.code, { type: "quiz:updated", quiz });
        return;
      }

      case "quiz:next": {
        const quiz = room.activeQuiz;
        if (!quiz || quiz.status === "finished") return;

        if (quiz.currentQuestionIndex + 1 < quiz.questions.length) {
          quiz.currentQuestionIndex += 1;
          quiz.status = "active";
          quiz.questionStartedAt = Date.now();
        } else {
          quiz.status = "finished";
        }

        this.schedulePersist();
        this.broadcast(room.code, { type: "quiz:updated", quiz });
        return;
      }

      case "quiz:close": {
        room.activeQuiz = null;
        this.schedulePersist();
        this.broadcast(room.code, { type: "quiz:updated", quiz: null });
        return;
      }
    }
  }

  public startHeartbeat(wss: WebSocketServer) {
    const interval = setInterval(() => {
      for (const peers of this.peersByRoom.values()) {
        for (const peer of peers) {
          if (!peer.isAlive) {
            try {
              peer.ws.terminate();
            } catch {}
            continue;
          }
          peer.isAlive = false;
          try {
            peer.ws.ping();
          } catch {}
        }
      }
    }, 30000);

    wss.on("close", () => clearInterval(interval));
  }
}

export function registerStudyRoomServer(app: Express, httpServer: HttpServer) {
  const manager = new StudyRoomManager();
  const wss = new WebSocketServer({ noServer: true });
  manager.startHeartbeat(wss);

  httpServer.on("upgrade", (req, socket, head) => {
    try {
      const parsed = new URL(req.url || "/", "http://localhost");
      if (parsed.pathname === "/ws/study-rooms") {
        wss.handleUpgrade(req, socket, head, (ws) => {
          manager.handleConnection(ws, req);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  // REST API: List public Study Rooms
  app.get("/api/study-rooms", (_req: Request, res: Response) => {
    res.json(manager.listPublicRooms());
  });

  // REST API: Check / Fetch room summary by code
  app.get("/api/study-rooms/:code", (req: Request, res: Response) => {
    const code = sanitizeText(req.params.code, 12).toUpperCase();
    if (!ROOM_CODE_REGEX.test(code)) {
      return res.status(400).json({ error: "Invalid room code format." });
    }
    const summary = manager.getRoomSummary(code);
    if (!summary) {
      return res.status(404).json({ error: "Study room not found." });
    }
    return res.json(summary);
  });

  // REST API: Create new Study Room
  app.post("/api/study-rooms", (req: Request, res: Response) => {
    try {
      const { name, subject, description, isPublic, hostEmail, hostName } = req.body || {};
      const created = manager.createRoom({
        name,
        subject,
        description,
        isPublic,
        hostEmail,
        hostName,
      });
      return res.status(201).json(created);
    } catch (err: any) {
      return res.status(400).json({ error: err?.message || "Could not create study room." });
    }
  });

  // REST API: Close / Delete Study Room (Host or Permanent Admin only)
  app.delete("/api/study-rooms/:code", (req: Request, res: Response) => {
    const code = sanitizeText(req.params.code, 12).toUpperCase();
    const requesterEmail = sanitizeText(
      (req.headers["x-user-email"] as string) || req.body?.requesterEmail || "",
      120
    );
    if (!ROOM_CODE_REGEX.test(code) || !requesterEmail) {
      return res.status(400).json({ error: "Room code and requester email are required." });
    }
    const deleted = manager.deleteRoom(code, requesterEmail);
    if (!deleted) {
      return res.status(403).json({ error: "Only the room host or official admin can close this room." });
    }
    return res.json({ success: true });
  });
}
