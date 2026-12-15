import React, { useState, useEffect, useRef } from "react";
import {
  WifiOff,
  Wifi,
  Video,
  FileText,
  HelpCircle,
  Trash2,
  Download,
  Upload,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  HardDrive,
  FileDown,
  BookOpen,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Language } from "../lib/translations";
import { ThemeConfig } from "../lib/themes";
import { StudyNote } from "../types";
import {
  OfflineVideoItem,
  OfflineNoteItem,
  OfflineStorageSummary,
  OFFLINE_VAULT_EVENT,
  getOfflineVideos,
  getOfflineNotes,
  getOfflineQuizPacks,
  getOfflineStorageSummary,
  saveStudyNoteOffline,
  importLocalPdfNoteOffline,
  importLocalVideoOffline,
  saveQuizPackOffline,
  recordOfflineQuizAttempt,
  removeOfflineVideo,
  removeOfflineNote,
  removeOfflineQuizPack,
  clearAllOfflineVault,
  formatBytes,
} from "../lib/offlineVault";
import { BUILTIN_QUIZ_PACKS, OfflineQuizPack } from "../lib/offlineQuizPacks";
import { exportStudyNoteToPdf } from "../lib/notePdfExport";
import { useOnlineStatus } from "./OfflineIndicator";
import PWAInstallButton from "./PWAInstallButton";

interface OfflineVaultProps {
  lang: Language;
  theme: ThemeConfig;
  notes: StudyNote[];
}

type VaultTab = "videos" | "notes" | "quizzes";

export default function OfflineVault({
  lang,
  theme,
  notes,
}: OfflineVaultProps) {
  const isBn = lang === "bn";
  const { isOnline } = useOnlineStatus();

  const [activeTab, setActiveTab] = useState<VaultTab>("notes");
  const [offlineVideos, setOfflineVideos] = useState<OfflineVideoItem[]>([]);
  const [offlineNotes, setOfflineNotes] = useState<OfflineNoteItem[]>([]);
  const [offlineQuizzes, setOfflineQuizzes] = useState<OfflineQuizPack[]>([]);
  const [storageSummary, setStorageSummary] = useState<OfflineStorageSummary>({
    videoCount: 0,
    noteCount: 0,
    quizCount: 0,
    totalVaultBytes: 0,
  });

  // Selected items for offline viewing
  const [activeVideo, setActiveVideo] = useState<OfflineVideoItem | null>(null);
  const [activeVideoBlobUrl, setActiveVideoBlobUrl] = useState<string | null>(null);

  const [activeNote, setActiveNote] = useState<OfflineNoteItem | null>(null);
  const [activeNoteBlobUrl, setActiveNoteBlobUrl] = useState<string | null>(null);
  const [noteFlashcardIdx, setNoteFlashcardIdx] = useState(0);
  const [isFlashcardFlipped, setIsFlashcardFlipped] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Offline Quiz Runner state
  const [activeQuiz, setActiveQuiz] = useState<OfflineQuizPack | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Import & feedback state
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const refreshVault = async () => {
    try {
      const [vids, nts, qzs, summary] = await Promise.all([
        getOfflineVideos(),
        getOfflineNotes(),
        getOfflineQuizPacks(),
        getOfflineStorageSummary(),
      ]);
      setOfflineVideos(vids);
      setOfflineNotes(nts);
      setOfflineQuizzes(qzs);
      setStorageSummary(summary);
    } catch (err) {
      console.error("Failed to load Offline Vault:", err);
    }
  };

  useEffect(() => {
    refreshVault();
    const handler = () => refreshVault();
    window.addEventListener(OFFLINE_VAULT_EVENT, handler);
    return () => window.removeEventListener(OFFLINE_VAULT_EVENT, handler);
  }, []);

  // Manage Blob object URL for active video safely
  useEffect(() => {
    if (activeVideo?.blob) {
      const url = URL.createObjectURL(activeVideo.blob);
      setActiveVideoBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setActiveVideoBlobUrl(null);
  }, [activeVideo]);

  // Manage Blob object URL for active PDF/image attachment safely
  useEffect(() => {
    if (activeNote?.attachmentBlob) {
      const url = URL.createObjectURL(activeNote.attachmentBlob);
      setActiveNoteBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setActiveNoteBlobUrl(null);
  }, [activeNote]);

  const handleImportVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    if (!file.type.startsWith("video/")) {
      showToast(
        isBn
          ? "অনুগ্রহ করে MP4 বা WebM ভিডিও ফাইল নির্বাচন করুন।"
          : "Please select a valid MP4 or WebM video file."
      );
      return;
    }

    try {
      const saved = await importLocalVideoOffline(file, {
        title: file.name.replace(/\.[^/.]+$/, ""),
        subject: "Mathematics",
        description: isBn
          ? "অফলাইন প্লেব্যাকের জন্য ডিভাইস থেকে সংরক্ষিত ভিডিও লেকচার।"
          : "Video lecture imported from device for offline playback.",
      });
      setActiveVideo(saved);
      showToast(
        isBn
          ? "ভিডিও লেকচার অফলাইন ভল্টে সংরক্ষিত হয়েছে!"
          : "Video lecture saved to Offline Vault!"
      );
    } catch {
      showToast(
        isBn
          ? "ভিডিও সেভ করতে সমস্যা হয়েছে (স্টোরেজ চেক করুন)।"
          : "Failed to save video. Check available browser storage."
      );
    }
  };

  const handleImportPdfFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isImage = file.type.startsWith("image/");
    if (!isPdf && !isImage) {
      showToast(
        isBn
          ? "অনুগ্রহ করে PDF বা ছবি (PNG/JPG) ফাইল নির্বাচন করুন।"
          : "Please select a PDF or image study note file."
      );
      return;
    }

    try {
      const saved = await importLocalPdfNoteOffline(file, {
        title: file.name.replace(/\.[^/.]+$/, ""),
        subject: "Mathematics",
      });
      setActiveNote(saved);
      showToast(
        isBn
          ? "পিডিএফ নোট অফলাইন ভল্টে সংরক্ষিত হয়েছে!"
          : "PDF note saved to Offline Vault!"
      );
    } catch {
      showToast(
        isBn
          ? "ফাইল সেভ করতে সমস্যা হয়েছে।"
          : "Could not save PDF file offline."
      );
    }
  };

  const handleSyncAllLibraryNotes = async () => {
    if (notes.length === 0) {
      showToast(
        isBn
          ? "আপনার নোট লাইব্রেরিতে এখনো কোনো নোট নেই।"
          : "No notes found in your Study Notes library yet."
      );
      return;
    }
    setIsSyncingAll(true);
    try {
      for (const note of notes) {
        await saveStudyNoteOffline(note);
      }
      showToast(
        isBn
          ? `${notes.length}টি স্টাডি নোট অফলাইনের জন্য সেভ করা হয়েছে!`
          : `Saved all ${notes.length} study notes for offline reading!`
      );
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleDownloadQuizPack = async (pack: OfflineQuizPack) => {
    await saveQuizPackOffline(pack);
    showToast(
      isBn
        ? `"${pack.titleBn}" কুইজ প্যাক অফলাইনে ডাউনলোড হয়েছে!`
        : `Downloaded "${pack.titleEn}" for offline practice!`
    );
  };

  const handleDownloadAllQuizPacks = async () => {
    setIsSyncingAll(true);
    try {
      for (const pack of BUILTIN_QUIZ_PACKS) {
        await saveQuizPackOffline(pack);
      }
      showToast(
        isBn
          ? `সব ${BUILTIN_QUIZ_PACKS.length}টি কুইজ প্যাক অফলাইনের জন্য ডাউনলোড হয়েছে!`
          : `Downloaded all ${BUILTIN_QUIZ_PACKS.length} quiz packs for offline use!`
      );
    } finally {
      setIsSyncingAll(false);
    }
  };

  const startOfflineQuiz = (pack: OfflineQuizPack) => {
    setActiveQuiz(pack);
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  const handleQuizOptionClick = (optIdx: number) => {
    if (!activeQuiz || selectedOption !== null) return;
    setSelectedOption(optIdx);
    const currentQ = activeQuiz.questions[quizIndex];
    if (optIdx === currentQ.correctIndex) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const handleNextQuizQuestion = async () => {
    if (!activeQuiz) return;
    if (quizIndex + 1 < activeQuiz.questions.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      const percent = Math.round((quizScore / activeQuiz.questions.length) * 100);
      setQuizFinished(true);
      await recordOfflineQuizAttempt(activeQuiz.id, percent);
    }
  };

  const handleExportOfflineNotePdf = async (note: OfflineNoteItem) => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportStudyNoteToPdf(
        {
          id: note.id,
          title: note.title,
          subject: note.subject as StudyNote["subject"],
          content: note.content,
          timestamp: note.timestamp,
          summaryPoints: note.summaryPoints,
          flashcards: note.flashcards,
          tags: note.tags,
        },
        lang,
        note.subject
      );
      showToast(
        isBn
          ? "অফলাইন নোটটি PDF হিসেবে ডাউনলোড হয়েছে!"
          : "Offline note exported as PDF!"
      );
    } catch {
      showToast(
        isBn
          ? "PDF তৈরি করতে সমস্যা হয়েছে।"
          : "Could not export PDF."
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const savedQuizIds = new Set(offlineQuizzes.map((q) => q.id));

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                {isOnline ? (
                  <>
                    <Wifi className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{isBn ? "অনলাইন মোড" : "Online"}</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-amber-600" />
                    <span>{isBn ? "অফলাইন মোড সক্রিয়" : "Offline Mode Active"}</span>
                  </>
                )}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatBytes(storageSummary.totalVaultBytes)}{" "}
                {isBn ? "সংরক্ষিত" : "cached locally"}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
              {isBn
                ? "অফলাইন স্টাডি লাইব্রেরি"
                : "Offline Study Vault"}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {isBn
                ? "দুর্বল নেটওয়ার্ক বা ইন্টারনেট ছাড়াই ডাউনলোড করা ভিডিও লেকচার, পিডিএফ নোটস, ফ্ল্যাশকার্ড এবং কুইজ ব্যবহার করুন।"
                : "Access your downloaded video lectures, PDF study notes, flashcards, and practice quizzes anytime with zero internet connection."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <PWAInstallButton lang={lang} />
            <button
              type="button"
              onClick={handleDownloadAllQuizPacks}
              disabled={isSyncingAll}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {isBn ? "সব কুইজ প্যাক ডাউনলোড" : "Download All Quizzes"}
              </span>
            </button>
          </div>
        </div>

        {/* Clean 4-Column Offline Inventory Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-xs text-slate-500 font-medium">
              {isBn ? "অফলাইন ভিডিও" : "Offline Videos"}
            </div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              {storageSummary.videoCount}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-xs text-slate-500 font-medium">
              {isBn ? "অফলাইন PDF ও নোট" : "Offline PDFs & Notes"}
            </div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              {storageSummary.noteCount}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-xs text-slate-500 font-medium">
              {isBn ? "অফলাইন কুইজ প্যাক" : "Offline Quiz Packs"}
            </div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
              {storageSummary.quizCount}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs text-slate-500 font-medium">
                {isBn ? "ডিভাইস স্টোরেজ" : "Vault Storage"}
              </div>
              <div className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatBytes(storageSummary.totalVaultBytes)}
              </div>
            </div>
            {storageSummary.totalVaultBytes > 0 && (
              <button
                type="button"
                onClick={async () => {
                  await clearAllOfflineVault();
                  setActiveVideo(null);
                  setActiveNote(null);
                  setActiveQuiz(null);
                  showToast(
                    isBn
                      ? "অফলাইন স্টোরেজ পরিষ্কার করা হয়েছে।"
                      : "Cleared offline vault storage."
                  );
                }}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title={isBn ? "সব অফলাইন ডেটা মুছুন" : "Clear all offline data"}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Inline feedback banner */}
      {statusMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Segmented Category Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 border border-slate-200"
        >
          {[
            {
              id: "notes" as VaultTab,
              label: isBn ? "পিডিএফ ও নোটস" : "PDFs & Notes",
              count: offlineNotes.length,
              icon: FileText,
            },
            {
              id: "videos" as VaultTab,
              label: isBn ? "ভিডিও লেকচার" : "Video Lectures",
              count: offlineVideos.length,
              icon: Video,
            },
            {
              id: "quizzes" as VaultTab,
              label: isBn ? "অফলাইন কুইজ" : "Offline Quizzes",
              count: offlineQuizzes.length,
              icon: HelpCircle,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span className="font-mono tabular-nums text-[11px] opacity-70">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Context Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/*"
            onChange={handleImportVideoFile}
            className="hidden"
          />
          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            onChange={handleImportPdfFile}
            className="hidden"
          />

          {activeTab === "videos" && (
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-indigo-600" />
              <span>
                {isBn ? "ভিডিও ফাইল যোগ করুন (MP4)" : "Import Video File (MP4)"}
              </span>
            </button>
          )}

          {activeTab === "notes" && (
            <>
              <button
                type="button"
                onClick={handleSyncAllLibraryNotes}
                disabled={isSyncingAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  {isBn
                    ? `সব স্টাডি নোট সেভ করুন (${notes.length})`
                    : `Save All Library Notes (${notes.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => pdfInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isBn ? "PDF আপলোড করুন" : "Import PDF Note"}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ==================== TAB 1: OFFLINE PDFs & NOTES ==================== */}
      {activeTab === "notes" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Saved Notes List */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between bg-slate-50/70">
              <h2 className="text-sm font-bold text-slate-900">
                {isBn ? "ডাউনলোড করা নোটস ও পিডিএফ" : "Saved Offline Notes & PDFs"}
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {offlineNotes.length}
              </span>
            </div>

            {offlineNotes.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <BookOpen className="h-8 w-8 text-slate-300 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-800">
                    {isBn
                      ? "এখনো কোনো অফলাইন নোট নেই"
                      : "No offline notes saved yet"}
                  </p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    {isBn
                      ? "উপরের বাটনে ক্লিক করে আপনার সব নোট সেভ করুন অথবা যেকোনো PDF ফাইল ডিভাইস থেকে যোগ করুন।"
                      : "Save notes from your Study Notes library or import any PDF document to read without internet."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
                {offlineNotes.map((note) => {
                  const isSelected = activeNote?.id === note.id;
                  return (
                    <div
                      key={note.id}
                      onClick={() => {
                        setActiveNote(note);
                        setNoteFlashcardIdx(0);
                        setIsFlashcardFlipped(false);
                      }}
                      className={`p-4 cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                        isSelected
                          ? "bg-indigo-50/70"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs text-slate-500 flex items-center gap-1.5">
                          <span>{note.subject}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatBytes(note.sizeBytes)}
                          </span>
                          {note.attachmentType && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="uppercase font-semibold text-indigo-700">
                                {note.attachmentType}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {note.title}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {note.content}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await removeOfflineNote(note.id);
                          if (activeNote?.id === note.id) setActiveNote(null);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        title={isBn ? "অফলাইন থেকে মুছুন" : "Remove offline copy"}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Offline Note & PDF Reader */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5 min-h-[420px]">
            {activeNote ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{activeNote.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {isBn ? "অফলাইনে প্রস্তুত" : "Ready Offline"}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-950">
                      {activeNote.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleExportOfflineNotePdf(activeNote)}
                      disabled={isExportingPdf}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer disabled:opacity-50"
                    >
                      <FileDown className="h-3.5 w-3.5" />
                      <span>{isBn ? "PDF ডাউনলোড" : "Export PDF"}</span>
                    </button>
                  </div>
                </div>

                {/* Embedded Offline PDF or Image Viewer */}
                {activeNoteBlobUrl && activeNote.attachmentType === "pdf" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-semibold truncate">
                        {activeNote.attachmentName || "Offline Document.pdf"}
                      </span>
                      <a
                        href={activeNoteBlobUrl}
                        download={activeNote.attachmentName || `${activeNote.title}.pdf`}
                        className="font-bold text-indigo-600 hover:underline whitespace-nowrap shrink-0"
                      >
                        {isBn ? "ডিভাইসে সেভ করুন" : "Save File"}
                      </a>
                    </div>
                    <iframe
                      src={activeNoteBlobUrl}
                      title={activeNote.title}
                      className="w-full h-[420px] rounded-xl border border-slate-200 bg-slate-50"
                    />
                  </div>
                )}

                {activeNoteBlobUrl && activeNote.attachmentType === "image" && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img
                      src={activeNoteBlobUrl}
                      alt={activeNote.title}
                      className="w-full max-h-[420px] object-contain"
                    />
                  </div>
                )}

                {/* Full Offline Note Text */}
                <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {activeNote.content}
                </div>

                {/* Offline Summary Points */}
                {activeNote.summaryPoints && activeNote.summaryPoints.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      {isBn ? "মূল সারসংক্ষেপ" : "Key Summary Points"}
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                      {activeNote.summaryPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Offline Flashcards Viewer */}
                {activeNote.flashcards && activeNote.flashcards.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        {isBn ? "অফলাইন ফ্ল্যাশকার্ড" : "Offline Flashcards"}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {noteFlashcardIdx + 1} / {activeNote.flashcards.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsFlashcardFlipped((p) => !p)}
                      className={`w-full text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                        isFlashcardFlipped
                          ? "bg-slate-900 border-slate-800 text-white"
                          : "bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100"
                      }`}
                    >
                      <div className="text-xs opacity-70 mb-2">
                        {isFlashcardFlipped
                          ? isBn ? "উত্তর (উল্টাতে ক্লিক করুন)" : "Answer (click to flip)"
                          : isBn ? "প্রশ্ন (উত্তর দেখতে ক্লিক করুন)" : "Question (click to reveal)"}
                      </div>
                      <p className="text-sm font-semibold leading-relaxed">
                        {isFlashcardFlipped
                          ? activeNote.flashcards[noteFlashcardIdx].back
                          : activeNote.flashcards[noteFlashcardIdx].front}
                      </p>
                    </button>
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setNoteFlashcardIdx((prev) =>
                            prev === 0 ? activeNote.flashcards!.length - 1 : prev - 1
                          );
                          setIsFlashcardFlipped(false);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>{isBn ? "পূর্ববর্তী" : "Prev"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNoteFlashcardIdx(
                            (prev) => (prev + 1) % activeNote.flashcards!.length
                          );
                          setIsFlashcardFlipped(false);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <span>{isBn ? "পরবর্তী" : "Next"}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center space-y-2 text-slate-500">
                <FileText className="h-9 w-9 text-slate-300" />
                <p className="text-sm font-bold text-slate-700">
                  {isBn
                    ? "পড়ার জন্য বাম দিক থেকে একটি নোট বা PDF নির্বাচন করুন"
                    : "Select a saved note or PDF to read offline"}
                </p>
                <p className="text-xs max-w-sm">
                  {isBn
                    ? "ডাউনলোড করা নোট, ফ্ল্যাশকার্ড এবং পিডিএফ ফাইলগুলো কোনো ইন্টারনেট ছাড়াই এখানে খুলবে।"
                    : "All saved notes, flashcards, and imported PDFs open directly from browser storage without network access."}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: OFFLINE VIDEO LECTURES ==================== */}
      {activeTab === "videos" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Offline Video Queue */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between bg-slate-50/70">
              <h2 className="text-sm font-bold text-slate-900">
                {isBn ? "সংরক্ষিত ভিডিও লেকচার" : "Saved Video Lectures"}
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {offlineVideos.length}
              </span>
            </div>

            {offlineVideos.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <Video className="h-8 w-8 text-slate-300 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-800">
                    {isBn
                      ? "কোনো অফলাইন ভিডিও সেভ করা নেই"
                      : "No offline videos downloaded yet"}
                  </p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    {isBn
                      ? "ভিডিও পোর্টাল থেকে 'Save Offline' বাটনে ক্লিক করুন অথবা আপনার ডিভাইসের MP4 লেকচার ফাইল এখানে ইমপোর্ট করুন।"
                      : "Save lectures from Video Library or import an MP4/WebM lecture file directly from your device."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isBn ? "MP4 ভিডিও যোগ করুন" : "Import MP4 Lecture"}</span>
                </button>
              </div>
            ) : (
              <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
                {offlineVideos.map((vid) => {
                  const isSelected = activeVideo?.id === vid.id;
                  const hasOfflineBlob = vid.sourceType === "blob" || vid.sourceType === "local-file";
                  return (
                    <div
                      key={vid.id}
                      onClick={() => setActiveVideo(vid)}
                      className={`p-4 cursor-pointer transition-colors flex items-start justify-between gap-3 ${
                        isSelected ? "bg-indigo-50/70" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                          <span>{vid.subject}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatBytes(vid.sizeBytes)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              hasOfflineBlob
                                ? "text-emerald-700 font-semibold"
                                : "text-amber-700 font-semibold"
                            }
                          >
                            {hasOfflineBlob
                              ? isBn ? "সম্পূর্ণ অফলাইন ভিডিও" : "Full Offline Video"
                              : isBn ? "অফলাইন নোটস সংরক্ষিত" : "Offline Study Guide"}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                          {vid.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          await removeOfflineVideo(vid.id);
                          if (activeVideo?.id === vid.id) setActiveVideo(null);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        title={isBn ? "ভিডিও মুছুন" : "Remove video"}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Offline Video Player */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 min-h-[420px]">
            {activeVideo ? (
              <>
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950 aspect-video relative flex items-center justify-center">
                  {activeVideoBlobUrl ? (
                    <video
                      key={activeVideo.id}
                      src={activeVideoBlobUrl}
                      controls
                      className="w-full h-full"
                    />
                  ) : isOnline && activeVideo.videoUrl ? (
                    activeVideo.videoUrl.includes("youtube.com") ||
                    activeVideo.videoUrl.includes("youtu.be") ||
                    activeVideo.videoUrl.includes("vimeo.com") ? (
                      <iframe
                        src={activeVideo.videoUrl}
                        title={activeVideo.title}
                        className="w-full h-full"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        src={activeVideo.videoUrl}
                        controls
                        className="w-full h-full"
                      />
                    )
                  ) : (
                    <div className="p-6 text-center text-white space-y-2 max-w-md">
                      <WifiOff className="h-8 w-8 text-amber-400 mx-auto" />
                      <p className="text-sm font-bold">
                        {isBn
                          ? "ইউটিউব ভিডিও স্ট্রিম করতে ইন্টারনেট প্রয়োজন"
                          : "Embedded stream requires internet"}
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {isBn
                          ? "তবে এই লেকচারের সম্পূর্ণ বিবরণ ও পয়েন্টগুলো নিচে অফলাইনে পড়তে পারবেন। সম্পূর্ণ অফলাইন প্লেব্যাকের জন্য MP4 ফাইল ইমপোর্ট করুন।"
                          : "Your lecture notes and summary are available offline below. For full zero-internet video playback, import an MP4 lecture file."}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>{activeVideo.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeVideo.uploadedBy}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatBytes(activeVideo.sizeBytes)}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-950">
                    {activeVideo.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                    {activeVideo.description}
                  </p>
                </div>
              </>
            ) : (
              <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center space-y-2 text-slate-500">
                <Play className="h-9 w-9 text-slate-300" />
                <p className="text-sm font-bold text-slate-700">
                  {isBn
                    ? "প্লে করার জন্য একটি অফলাইন ভিডিও নির্বাচন করুন"
                    : "Select a saved lecture to play offline"}
                </p>
                <p className="text-xs max-w-sm">
                  {isBn
                    ? "সরাসরি ডাউনলোড করা বা ইমপোর্ট করা MP4 ভিডিও কোনো ইন্টারনেট ছাড়াই স্মুথভাবে চলবে।"
                    : "Downloaded and imported MP4/WebM lectures play smoothly directly from local device storage."}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: OFFLINE QUIZZES ==================== */}
      {activeTab === "quizzes" && (
        <div className="space-y-6">
          {/* Active Offline Quiz Player */}
          {activeQuiz ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 max-w-3xl mx-auto space-y-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>{isBn ? activeQuiz.subjectBn : activeQuiz.subjectEn}</span>
                    <span aria-hidden="true">·</span>
                    <span>{isBn ? "অফলাইন কুইজ মোড" : "Offline Quiz Mode"}</span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-950 mt-0.5">
                    {isBn ? activeQuiz.titleBn : activeQuiz.titleEn}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveQuiz(null)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
                >
                  {isBn ? "তালিকায় ফিরুন" : "Back to Packs"}
                </button>
              </div>

              {quizFinished ? (
                <div className="py-6 text-center space-y-5">
                  <div className="inline-flex h-16 w-16 rounded-2xl bg-emerald-50 border border-emerald-200 items-center justify-center text-emerald-700">
                    <Sparkles className="h-8 w-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-950">
                      {isBn ? "কুইজ সম্পন্ন হয়েছে!" : "Quiz Completed!"}
                    </h3>
                    <p className="text-sm text-slate-600 font-mono tabular-nums">
                      {isBn
                        ? `আপনার স্কোর: ${quizScore} / ${activeQuiz.questions.length} (${Math.round(
                            (quizScore / activeQuiz.questions.length) * 100
                          )}%)`
                        : `Your Score: ${quizScore} / ${activeQuiz.questions.length} (${Math.round(
                            (quizScore / activeQuiz.questions.length) * 100
                          )}%)`}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => startOfflineQuiz(activeQuiz)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{isBn ? "আবার খেলুন" : "Retry Quiz"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveQuiz(null)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {isBn ? "অন্য কুইজ দেখুন" : "Browse Packs"}
                    </button>
                  </div>
                </div>
              ) : (
                (() => {
                  const q = activeQuiz.questions[quizIndex];
                  const options = isBn ? q.optionsBn : q.optionsEn;
                  return (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                        <span>
                          {isBn
                            ? `প্রশ্ন ${quizIndex + 1} / ${activeQuiz.questions.length}`
                            : `Question ${quizIndex + 1} of ${activeQuiz.questions.length}`}
                        </span>
                        <span>
                          {isBn ? `সঠিক: ${quizScore}` : `Correct: ${quizScore}`}
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 transition-all duration-300"
                          style={{
                            width: `${((quizIndex + 1) / activeQuiz.questions.length) * 100}%`,
                          }}
                        />
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {isBn ? q.questionBn : q.questionEn}
                      </h3>

                      <div className="grid grid-cols-1 gap-2.5">
                        {options.map((opt, idx) => {
                          const isSelected = selectedOption === idx;
                          const isCorrect = idx === q.correctIndex;
                          let style =
                            "border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/40 text-slate-800";
                          if (selectedOption !== null) {
                            if (isCorrect) {
                              style =
                                "border-emerald-500 bg-emerald-50 text-emerald-950";
                            } else if (isSelected) {
                              style = "border-rose-500 bg-rose-50 text-rose-950";
                            } else {
                              style = "border-slate-200 bg-slate-50 text-slate-400";
                            }
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleQuizOptionClick(idx)}
                              disabled={selectedOption !== null}
                              className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-semibold transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${style}`}
                            >
                              <span>
                                <span className="font-mono mr-2 opacity-60">
                                  {String.fromCharCode(65 + idx)}.
                                </span>
                                {opt}
                              </span>
                              {selectedOption !== null && isCorrect && (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                              )}
                              {selectedOption !== null && isSelected && !isCorrect && (
                                <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {selectedOption !== null && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                          <div className="text-xs font-bold text-slate-700">
                            {isBn ? "ব্যাখ্যা:" : "Explanation:"}
                          </div>
                          <p className="text-sm text-slate-700 leading-relaxed">
                            {isBn ? q.explanationBn : q.explanationEn}
                          </p>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={handleNextQuizQuestion}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                            >
                              <span>
                                {quizIndex + 1 < activeQuiz.questions.length
                                  ? isBn ? "পরবর্তী প্রশ্ন" : "Next Question"
                                  : isBn ? "ফলাফল দেখুন" : "View Score"}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Downloaded & Ready Offline Quizzes */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    {isBn
                      ? "ডাউনলোড করা কুইজ (অফলাইনে খেলুন)"
                      : "Downloaded Quizzes (Ready Offline)"}
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {offlineQuizzes.length} {isBn ? "টি প্যাক" : "packs"}
                  </span>
                </div>

                {offlineQuizzes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
                    {isBn
                      ? "নিচের তালিকা থেকে কুইজ প্যাক ডাউনলোড করুন—এরপর ইন্টারনেট ছাড়াই অনুশীলন করতে পারবেন।"
                      : "Download any quiz pack below to practice anytime without an internet connection."}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {offlineQuizzes.map((pack) => (
                      <div
                        key={pack.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span>
                              {isBn ? pack.subjectBn : pack.subjectEn} · {pack.level}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeOfflineQuizPack(pack.id)}
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              title={isBn ? "মুছুন" : "Remove"}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <h3 className="text-base font-bold text-slate-950">
                            {isBn ? pack.titleBn : pack.titleEn}
                          </h3>
                          <div className="text-xs text-slate-600 font-mono tabular-nums flex flex-wrap items-center gap-2">
                            <span>
                              {pack.questions.length}{" "}
                              {isBn ? "টি প্রশ্ন" : "questions"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {isBn ? "সর্বোচ্চ স্কোর:" : "Best:"}{" "}
                              {pack.bestScore !== undefined ? `${pack.bestScore}%` : "—"}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => startOfflineQuiz(pack)}
                          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>{isBn ? "অফলাইন কুইজ শুরু করুন" : "Start Offline Quiz"}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Available Packs to Download */}
              <div className="space-y-3 pt-2">
                <h2 className="text-base font-bold text-slate-900">
                  {isBn
                    ? "ডাউনলোডযোগ্য কুইজ প্যাকসমূহ"
                    : "Available Quiz Packs to Download"}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {BUILTIN_QUIZ_PACKS.map((pack) => {
                    const isSaved = savedQuizIds.has(pack.id);
                    return (
                      <div
                        key={pack.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 flex items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="text-xs text-slate-500">
                            {isBn ? pack.subjectBn : pack.subjectEn} · {pack.level} ·{" "}
                            <span className="font-mono tabular-nums">
                              {pack.questions.length} Qs
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {isBn ? pack.titleBn : pack.titleEn}
                          </h3>
                        </div>

                        {isSaved ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 whitespace-nowrap shrink-0">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>{isBn ? "সংরক্ষিত" : "Saved"}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDownloadQuizPack(pack)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5 text-indigo-600" />
                            <span>{isBn ? "ডাউনলোড" : "Download"}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quiet Device Storage Note */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-slate-500 shrink-0" />
          <span>
            {isBn
              ? "সব অফলাইন ফাইল আপনার ডিভাইসের IndexedDB স্টোরেজে সুরক্ষিত থাকে—নেটওয়ার্ক না থাকলেও সরাসরি ব্যবহার করা যায়।"
              : "All offline lectures, PDFs, and quizzes are stored locally in your browser's IndexedDB for zero-network study."}
          </span>
        </div>
      </div>
    </div>
  );
}
