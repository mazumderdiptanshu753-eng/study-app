import { Flashcard, StudyNote, VideoLecture } from "../types";
import { OfflineQuizPack } from "./offlineQuizPacks";

const DB_NAME = "studyhub_offline_vault_v1";
const DB_VERSION = 1;

export const OFFLINE_VAULT_EVENT = "studyhub:offline-vault-updated";

export interface OfflineVideoItem {
  id: string;
  title: string;
  description: string;
  subject: string;
  uploadedBy: string;
  videoUrl: string;
  timestamp: string;
  savedAt: string;
  sourceType: "blob" | "local-file" | "cached-meta";
  mimeType?: string;
  blob?: Blob;
  sizeBytes: number;
  commentsCount?: number;
}

export interface OfflineNoteItem {
  id: string;
  title: string;
  subject: string;
  content: string;
  timestamp: string;
  savedAt: string;
  summaryPoints?: string[];
  flashcards?: Flashcard[];
  tags?: string[];
  attachmentName?: string;
  attachmentType?: "pdf" | "image";
  attachmentUrl?: string;
  attachmentBlob?: Blob;
  sizeBytes: number;
}

export interface OfflineStorageSummary {
  videoCount: number;
  noteCount: number;
  quizCount: number;
  totalVaultBytes: number;
  browserUsageBytes?: number;
  browserQuotaBytes?: number;
}

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("videos")) {
        db.createObjectStore("videos", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("notes")) {
        db.createObjectStore("notes", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("quizzes")) {
        db.createObjectStore("quizzes", { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Failed to open Offline Vault DB"));
  });
}

function notifyVaultUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OFFLINE_VAULT_EVENT));
  }
}

async function putRecord<T>(storeName: "videos" | "notes" | "quizzes", record: T): Promise<void> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).put(record);
    tx.oncomplete = () => {
      db.close();
      notifyVaultUpdated();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

async function getAllRecords<T>(storeName: "videos" | "notes" | "quizzes"): Promise<T[]> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => {
      db.close();
      resolve((req.result as T[]) || []);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

async function deleteRecord(storeName: "videos" | "notes" | "quizzes", id: string): Promise<void> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => {
      db.close();
      notifyVaultUpdated();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const parts = dataUrl.split(",");
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
    const binary = atob(parts[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

function estimateTextBytes(obj: unknown): number {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return 1024;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

/* ==================== VIDEOS ==================== */

export async function saveVideoLectureOffline(lecture: VideoLecture): Promise<OfflineVideoItem> {
  let blob: Blob | undefined;
  let mimeType: string | undefined;
  let sourceType: OfflineVideoItem["sourceType"] = "cached-meta";

  const url = (lecture.videoUrl || "").trim();
  const isEmbedOnly =
    url.includes("youtube.com") ||
    url.includes("youtu.be") ||
    url.includes("vimeo.com");

  // For direct downloadable video files (.mp4, .webm, etc.), fetch and cache the real binary Blob
  if (url && !isEmbedOnly && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/"))) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const fetchedBlob = await response.blob();
        if (fetchedBlob.size > 0 && fetchedBlob.type.startsWith("video/")) {
          blob = fetchedBlob;
          mimeType = fetchedBlob.type;
          sourceType = "blob";
        }
      }
    } catch {
      // Cross-origin restriction or offline; fall back to caching metadata cleanly
    }
  }

  const metaSize = estimateTextBytes({
    title: lecture.title,
    description: lecture.description,
    subject: lecture.subject,
    videoUrl: lecture.videoUrl,
  });

  const item: OfflineVideoItem = {
    id: lecture.id,
    title: lecture.title,
    description: lecture.description,
    subject: lecture.subject || "Mathematics",
    uploadedBy: lecture.uploadedBy || "Study Hub",
    videoUrl: lecture.videoUrl,
    timestamp: lecture.timestamp || new Date().toISOString(),
    savedAt: new Date().toISOString(),
    sourceType,
    mimeType,
    blob,
    sizeBytes: (blob?.size || 0) + metaSize,
    commentsCount: lecture.comments?.length || 0,
  };

  await putRecord("videos", item);
  return item;
}

export async function importLocalVideoOffline(
  file: File,
  metadata: { title: string; subject: string; description: string; uploadedBy?: string }
): Promise<OfflineVideoItem> {
  const item: OfflineVideoItem = {
    id: `offline-vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: metadata.title.trim() || file.name,
    description: metadata.description.trim() || "Downloaded lecture saved for offline playback.",
    subject: metadata.subject || "Mathematics",
    uploadedBy: metadata.uploadedBy || "Local Device",
    videoUrl: "",
    timestamp: new Date().toISOString(),
    savedAt: new Date().toISOString(),
    sourceType: "local-file",
    mimeType: file.type || "video/mp4",
    blob: file,
    sizeBytes: file.size,
  };
  await putRecord("videos", item);
  return item;
}

export async function getOfflineVideos(): Promise<OfflineVideoItem[]> {
  const items = await getAllRecords<OfflineVideoItem>("videos");
  return items.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
}

export async function removeOfflineVideo(id: string): Promise<void> {
  await deleteRecord("videos", id);
}

/* ==================== NOTES & PDFs ==================== */

export async function saveStudyNoteOffline(note: StudyNote): Promise<OfflineNoteItem> {
  let attachmentBlob: Blob | undefined;

  if (note.attachmentUrl) {
    if (note.attachmentUrl.startsWith("data:")) {
      const converted = dataUrlToBlob(note.attachmentUrl);
      if (converted) attachmentBlob = converted;
    } else if (note.attachmentUrl.startsWith("http") || note.attachmentUrl.startsWith("/")) {
      try {
        const res = await fetch(note.attachmentUrl);
        if (res.ok) {
          attachmentBlob = await res.blob();
        }
      } catch {
        // Keep URL metadata if remote fetch fails
      }
    }
  }

  const textSize = estimateTextBytes({
    title: note.title,
    content: note.content,
    summaryPoints: note.summaryPoints,
    flashcards: note.flashcards,
  });

  const item: OfflineNoteItem = {
    id: note.id,
    title: note.title,
    subject: note.subject || "Mathematics",
    content: note.content,
    timestamp: note.timestamp || new Date().toISOString(),
    savedAt: new Date().toISOString(),
    summaryPoints: note.summaryPoints,
    flashcards: note.flashcards,
    tags: note.tags,
    attachmentName: note.attachmentName,
    attachmentType:
      note.attachmentType === "pdf" || note.attachmentType === "image"
        ? note.attachmentType
        : undefined,
    attachmentUrl: attachmentBlob ? undefined : note.attachmentUrl,
    attachmentBlob,
    sizeBytes: (attachmentBlob?.size || 0) + textSize,
  };

  await putRecord("notes", item);
  return item;
}

export async function importLocalPdfNoteOffline(
  file: File,
  metadata: { title: string; subject: string; notesText?: string }
): Promise<OfflineNoteItem> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const item: OfflineNoteItem = {
    id: `offline-note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: metadata.title.trim() || file.name.replace(/\.(pdf|png|jpg|jpeg)$/i, ""),
    subject: metadata.subject || "Mathematics",
    content:
      metadata.notesText?.trim() ||
      `Offline ${isPdf ? "PDF Document" : "Study Sheet"}: ${file.name}`,
    timestamp: new Date().toISOString(),
    savedAt: new Date().toISOString(),
    attachmentName: file.name,
    attachmentType: isPdf ? "pdf" : "image",
    attachmentBlob: file,
    sizeBytes: file.size + (metadata.notesText?.length || 0),
  };
  await putRecord("notes", item);
  return item;
}

export async function getOfflineNotes(): Promise<OfflineNoteItem[]> {
  const items = await getAllRecords<OfflineNoteItem>("notes");
  return items.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
}

export async function removeOfflineNote(id: string): Promise<void> {
  await deleteRecord("notes", id);
}

/* ==================== QUIZZES ==================== */

export async function saveQuizPackOffline(pack: OfflineQuizPack): Promise<OfflineQuizPack> {
  const saved: OfflineQuizPack = {
    ...pack,
    savedAt: pack.savedAt || new Date().toISOString(),
    attemptsCount: pack.attemptsCount || 0,
  };
  await putRecord("quizzes", saved);
  return saved;
}

export async function recordOfflineQuizAttempt(
  packId: string,
  scorePercent: number
): Promise<void> {
  const packs = await getAllRecords<OfflineQuizPack>("quizzes");
  const found = packs.find((p) => p.id === packId);
  if (!found) return;
  const updated: OfflineQuizPack = {
    ...found,
    bestScore: Math.max(found.bestScore ?? 0, scorePercent),
    attemptsCount: (found.attemptsCount || 0) + 1,
    lastAttemptedAt: new Date().toISOString(),
  };
  await putRecord("quizzes", updated);
}

export async function getOfflineQuizPacks(): Promise<OfflineQuizPack[]> {
  const items = await getAllRecords<OfflineQuizPack>("quizzes");
  return items.sort(
    (a, b) =>
      new Date(b.savedAt || 0).getTime() - new Date(a.savedAt || 0).getTime()
  );
}

export async function removeOfflineQuizPack(id: string): Promise<void> {
  await deleteRecord("quizzes", id);
}

/* ==================== STORAGE SUMMARY ==================== */

export async function getOfflineStorageSummary(): Promise<OfflineStorageSummary> {
  const [videos, notes, quizzes] = await Promise.all([
    getOfflineVideos().catch((): OfflineVideoItem[] => []),
    getOfflineNotes().catch((): OfflineNoteItem[] => []),
    getOfflineQuizPacks().catch((): OfflineQuizPack[] => []),
  ]);

  const totalVaultBytes =
    videos.reduce<number>((sum, v) => sum + (v.sizeBytes || 0), 0) +
    notes.reduce<number>((sum, n) => sum + (n.sizeBytes || 0), 0) +
    quizzes.reduce<number>((sum, q) => sum + estimateTextBytes(q), 0);

  let browserUsageBytes: number | undefined;
  let browserQuotaBytes: number | undefined;

  if (typeof navigator !== "undefined" && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      browserUsageBytes = est.usage;
      browserQuotaBytes = est.quota;
    } catch {
      // Ignore storage estimate unavailability
    }
  }

  return {
    videoCount: videos.length,
    noteCount: notes.length,
    quizCount: quizzes.length,
    totalVaultBytes,
    browserUsageBytes,
    browserQuotaBytes,
  };
}

export async function clearAllOfflineVault(): Promise<void> {
  const db = await openVaultDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["videos", "notes", "quizzes"], "readwrite");
    tx.objectStore("videos").clear();
    tx.objectStore("notes").clear();
    tx.objectStore("quizzes").clear();
    tx.oncomplete = () => {
      db.close();
      notifyVaultUpdated();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}
