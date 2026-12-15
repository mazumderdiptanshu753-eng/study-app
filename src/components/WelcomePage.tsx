import React, { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  FileDown,
  Layers,
  Calculator,
  Video,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  CheckCircle2,
} from "lucide-react";
import { Language, TRANSLATIONS } from "../lib/translations";
import { ThemeConfig, ThemeId } from "../lib/themes";
import heroDeskImg from "../assets/images/hero_academic_desk_1794824088842.jpg";
import studyVaultImg from "../assets/images/study_vault_preview_1794824089889.jpg";

interface WelcomePageProps {
  onStart: () => void;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  theme: ThemeConfig;
}

const ACCENT_STYLES: Record<
  ThemeId,
  {
    primaryBtn: string;
    accentText: string;
    subtleSurface: string;
    subtleBorder: string;
  }
> = {
  emerald: {
    primaryBtn: "bg-emerald-700 hover:bg-emerald-800 text-white focus-visible:ring-emerald-600",
    accentText: "text-emerald-700",
    subtleSurface: "bg-emerald-50",
    subtleBorder: "border-emerald-200",
  },
  cosmic: {
    primaryBtn: "bg-indigo-700 hover:bg-indigo-800 text-white focus-visible:ring-indigo-600",
    accentText: "text-indigo-700",
    subtleSurface: "bg-indigo-50",
    subtleBorder: "border-indigo-200",
  },
  aurora: {
    primaryBtn: "bg-cyan-700 hover:bg-cyan-800 text-white focus-visible:ring-cyan-600",
    accentText: "text-cyan-800",
    subtleSurface: "bg-cyan-50",
    subtleBorder: "border-cyan-200",
  },
  sunset: {
    primaryBtn: "bg-amber-700 hover:bg-amber-800 text-white focus-visible:ring-amber-600",
    accentText: "text-amber-800",
    subtleSurface: "bg-amber-50",
    subtleBorder: "border-amber-200",
  },
};

export default function WelcomePage({
  onStart,
  lang,
  onLanguageChange,
  theme,
}: WelcomePageProps) {
  const t = TRANSLATIONS[lang];
  const isBn = lang === "bn";
  const accent = ACCENT_STYLES[theme.id] || ACCENT_STYLES.emerald;

  const [previewTab, setPreviewTab] = useState<"note" | "flashcards" | "tracks">("note");
  const [cardIndex, setCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);
  const [vaultImgError, setVaultImgError] = useState(false);

  const sampleFlashcards = [
    {
      topic: isBn ? "জটিল সংখ্যা" : "Complex Analysis",
      front: isBn
        ? "অয়লারের অভেদ (Euler's Identity) লিখো।"
        : "State Euler's Identity relating e, i, and π.",
      back: "e^(iπ) + 1 = 0",
    },
    {
      topic: isBn ? "দ্বিঘাত সমীকরণ" : "Quadratic Equations",
      front: isBn
        ? "ax² + bx + c = 0 সমীকরণের মূলদ্বয় বাস্তব ও সমান হওয়ার শর্ত কী?"
        : "When does ax² + bx + c = 0 have equal real roots?",
      back: isBn
        ? "নিশ্চায়ক D = b² − 4ac = 0 হতে হবে।"
        : "When the discriminant Δ = b² − 4ac equals 0.",
    },
    {
      topic: isBn ? "ক্যালকুলাস" : "Integral Calculus",
      front: isBn ? "∫ (1/x) dx এর মান কত (x ≠ 0)?" : "Evaluate the indefinite integral ∫ (1/x) dx.",
      back: "ln|x| + C",
    },
  ];

  const activeCard = sampleFlashcards[cardIndex];

  const capabilities = [
    {
      num: "01",
      title: isBn ? "ধাপে ধাপে গণিত সমাধান" : "Step-by-Step Doubt Resolution",
      desc: isBn
        ? "যেকোনো জটিল গাণিতিক সমস্যা ছবি বা টেক্সট দিয়ে পরিষ্কার ব্যাখ্যা ও মূল ধারণা বুঝে নিন।"
        : "Break down algebra, geometry, and calculus problems into clear sequential steps with core concepts.",
    },
    {
      num: "02",
      title: isBn ? "অধ্যায়ভিত্তিক নোট ও PDF এক্সপোর্ট" : "Structured Study Vault & PDF Export",
      desc: isBn
        ? "সাজানো স্টাডি নোট, মূল পয়েন্ট সারসংক্ষেপ এবং এক ক্লিকে প্রিন্ট-রেডি A4 পিডিএফ ডাউনলোড।"
        : "Organize chapter notes, bullet takeaways, and export formatted A4 study sheets ready for revision.",
    },
    {
      num: "03",
      title: isBn ? "ফ্ল্যাশকার্ড ও ভিডিও ক্লাস" : "Active Recall & Video Lectures",
      desc: isBn
        ? "গুরুত্বপূর্ণ সূত্র মুখস্থ করার জন্য ইন্টারঅ্যাক্টিভ ফ্ল্যাশকার্ড এবং বিষয়ভিত্তিক ভিডিও লেকচার।"
        : "Drill essential formulas using interactive flashcards alongside structured recorded and live lessons.",
    },
  ];

  const tracks = [
    {
      code: "01",
      title: isBn ? "মাধ্যমিক স্তর (নবম - দশম)" : "Secondary (Class 9 - 10)",
      meta: isBn ? "বোর্ড সিলেবাস · জ্যামিতি · বীজগণিত" : "Board Syllabus · Geometry · Algebra",
      desc: isBn
        ? "অধ্যায়ভিত্তিক হ্যান্ডনোটস, বিগত বছরের বোর্ড প্রশ্ন এবং প্রাথমিক সূত্রাবলীর সহজ সংকলন।"
        : "Chapter-organized math notes, board paper archives, and foundational theorem breakdowns.",
    },
    {
      code: "02",
      title: isBn ? "উচ্চ মাধ্যমিক (একাদশ - দ্বাদশ)" : "Higher Secondary (Class 11 - 12)",
      meta: isBn ? "ক্যালকুলাস · ভেক্টর · ত্রিকোণমিতি" : "Calculus · Vectors · Trigonometry",
      desc: isBn
        ? "বোর্ড ও ভর্তি পরীক্ষার উপযোগী গভীর কনসেপ্ট, রিভিশন ফ্ল্যাশকার্ড এবং প্র্যাকটিস সেট।"
        : "Rigorous derivations, formula recall decks, and exam-oriented practice walkthroughs.",
    },
    {
      code: "03",
      title: isBn ? "ভর্তি ও সরকারি চাকরি প্রস্তুতি" : "Admission & Competitive Prep",
      meta: isBn ? "দ্রুত সমাধান · শর্টকাট · মডেল টেস্ট" : "Quantitative Aptitude · Speed Drills",
      desc: isBn
        ? "বিশ্ববিদ্যালয় ভর্তি ও প্রতিযোগিতামূলক পরীক্ষার জন্য অধ্যায়ভিত্তিক নোট ও পিডিএফ সংগ্রহ।"
        : "Focused quantitative revision sheets, timed focus sessions, and downloadable PDF references.",
    },
  ];

  return (
    <div
      id="welcome-page-container"
      className="min-h-[100dvh] w-full bg-slate-50 text-slate-900 flex flex-col selection:bg-slate-200 selection:text-slate-950"
    >
      {/* TOP BAR CONTRACT: 1-row, 3-zone header (Brand wordmark | 4 single-line links | 1 Primary CTA) */}
      <header className="sticky top-0 z-40 w-full bg-slate-50/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#welcome-page-container"
            className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 rounded-md"
          >
            {t.brandName || "Study Hub"}
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#capabilities"
              className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {isBn ? "বৈশিষ্ট্য" : "Capabilities"}
            </a>
            <a
              href="#preview"
              className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {isBn ? "নমুনা ডেস্ক" : "Workspace"}
            </a>
            <a
              href="#tracks"
              className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {isBn ? "প্রস্তুতি স্তর" : "Tracks"}
            </a>
            <a
              href="#about-portal"
              className="hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {isBn ? "পরিচিতি" : "Overview"}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onStart}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${accent.primaryBtn}`}
            >
              {isBn ? "প্রবেশ করুন" : "Enter Workspace"}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN EDITORIAL CONTENT */}
      <main className="flex-1 w-full">
        {/* HERO SECTION */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16">
          {/* Quiet Metadata Strip & Language Switcher Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-slate-600">
              <span>{t.welcomeSubtitle}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{isBn ? "শ্রেণি ৯–১২ ও ভর্তি" : "Class 9–12 & Competitive"}</span>
            </div>

            {/* Functional Segmented Language Selector */}
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 border border-slate-200 shrink-0"
            >
              <button
                type="button"
                id="btn-lang-welcome-en"
                onClick={() => onLanguageChange("en")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === "en"
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                English
              </button>
              <button
                type="button"
                id="btn-lang-welcome-bn"
                onClick={() => onLanguageChange("bn")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === "bn"
                    ? "bg-white text-slate-950 shadow-2xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                বাংলা
              </button>
            </div>
          </div>

          {/* 12-Column Balanced Hero Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Copy & Primary CTA */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-between space-y-8 py-1"
            >
              <div className="space-y-5">
                <h1
                  style={{ fontSize: "clamp(2.25rem, 3.9vw, 3.4rem)" }}
                  className="font-bold tracking-tight leading-[1.12] text-slate-950 text-balance max-w-xl"
                >
                  {t.welcomeTitlePrefix}
                  <span className={accent.accentText}>{t.welcomeTitleAccent}</span>
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl font-normal">
                  {isBn
                    ? "শ্রেণি ও প্রতিযোগিতামূলক পরীক্ষার জন্য গোছানো স্টাডি নোটস, ধাপে ধাপে গণিত সমাধান, ফ্ল্যাশকার্ড এবং এক ক্লিকে PDF এক্সপোর্ট—সবকিছু একটি পরিচ্ছন্ন ওয়ার্কস্পেসে।"
                    : "Organized mathematics notes, step-by-step problem walkthroughs, active-recall flashcards, and clean PDF exports built for focused daily revision."}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    id="btn-enter-academic-workspace"
                    onClick={onStart}
                    className={`inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-semibold shadow-sm transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${accent.primaryBtn}`}
                  >
                    <span>{t.welcomeStartButton}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <a
                    href="#preview"
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{isBn ? "নমুনা নোট দেখুন" : "Preview workspace"}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </a>
                </div>

                <p className="text-xs text-slate-500 font-medium">
                  {t.secureSessionNotice}
                </p>
              </div>
            </motion.div>

            {/* Right Dominant Hero Visual (16:9 Editorial Asset with Fallback) */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[400px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgError ? (
                  <img
                    src={heroDeskImg}
                    alt={
                      isBn
                        ? "অধ্যয়নের টেবিলে সাজানো গণিতের নোটবুক ও ডিজিটাল স্টাডি পোর্টাল"
                        : "Modern scholar desk with open mathematics notebook and study tablet"
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-700">
                    <Calculator className="h-12 w-12 mb-3 text-slate-500" />
                    <span className="text-sm font-semibold">Study Hub Academic Workspace</span>
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent text-white">
                  <div className="text-xs font-medium text-slate-200 flex flex-wrap items-center gap-2">
                    <span>{isBn ? "গণিত ও বিশ্লেষণ" : "Mathematics & Analysis"}</span>
                    <span aria-hidden="true">·</span>
                    <span>{isBn ? "পিডিএফ এক্সপোর্ট প্রস্তুত" : "A4 PDF Export Ready"}</span>
                  </div>
                  <p className="mt-1 text-sm sm:text-base font-semibold text-white">
                    {isBn
                      ? "নোটস, সূত্রাবলী ও অনুশীলন—সব এক জায়গায় সাজানো।"
                      : "Curated notes, structured formulas, and distraction-free study."}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-Column Summary Row below Hero Split */}
          <div className="mt-10 sm:mt-12 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1">
              <div className="text-xs font-mono tabular-nums text-slate-500">01</div>
              <div className="text-sm font-semibold text-slate-900">
                {isBn ? "তাৎক্ষণিক সমাধান" : "Guided Doubt Solver"}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isBn ? "ব্যাখ্যাসহ ধাপে ধাপে গণিতের সমাধান।" : "Clear step-by-step explanations with core intuition."}
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-mono tabular-nums text-slate-500">02</div>
              <div className="text-sm font-semibold text-slate-900">
                {isBn ? "স্টাডি নোট লাইব্রেরি" : "Curated Notes Vault"}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isBn ? "সাজানো নোট ও ফরমেটেড PDF ডাউনলোড।" : "Organized chapter sheets with one-click PDF export."}
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-mono tabular-nums text-slate-500">03</div>
              <div className="text-sm font-semibold text-slate-900">
                {isBn ? "অ্যাক্টিভ ফ্ল্যাশকার্ড" : "Recall Flashcards"}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isBn ? "গুরুত্বপূর্ণ সূত্র ও প্রমাণের দ্রুত রিভিশন।" : "Interactive Q&A cards built for exam retention."}
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-mono tabular-nums text-slate-500">04</div>
              <div className="text-sm font-semibold text-slate-900">
                {isBn ? "ক্লাস ও ফোকাস টাইমার" : "Video & Focus Timer"}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isBn ? "লেকচার ক্লাস ও নিরবচ্ছিন্ন পড়ার সময়।" : "Recorded classes paired with structured focus blocks."}
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 2: CORE CAPABILITIES & INTERACTIVE SAMPLE EXPLORER */}
        <section
          id="capabilities"
          className="bg-white border-y border-slate-200 py-14 sm:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: Editorial Image & Numbered Capabilities */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  {isBn ? "কার্যপ্রণালী" : "Study Architecture"}
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 text-balance">
                  {isBn
                    ? "অধ্যয়নের প্রতিটি ধাপের জন্য সুসংগঠিত টুলস"
                    : "Built around how serious students actually revise."}
                </h2>
              </div>

              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                {!vaultImgError ? (
                  <img
                    src={studyVaultImg}
                    alt={
                      isBn
                        ? "স্টাডি নোটস ও নোটবুক ফ্ল্যাট-লে"
                        : "Minimalist flat-lay of bound study notebook and formula sheets"
                    }
                    referrerPolicy="no-referrer"
                    onError={() => setVaultImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-600">
                    <BookOpen className="h-10 w-10 mb-2" />
                    <span className="text-xs font-semibold">Study Vault Preview</span>
                  </div>
                )}
              </div>

              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {capabilities.map((cap) => (
                  <div key={cap.num} className="py-4 space-y-1">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-400">
                        {cap.num}.
                      </span>
                      <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                        {cap.title}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pl-7">
                      {cap.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Live Interactive Workspace Sample Preview */}
            <div id="preview" className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <div className="text-xs font-medium text-slate-500">
                      {isBn ? "ইন্টারেক্টিভ প্রিভিউ" : "Interactive Preview"}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-950">
                      {isBn
                        ? "পোর্টালের ভেতরের অভিজ্ঞতা পরখ করুন"
                        : "Explore the Study Hub Format"}
                    </h3>
                  </div>

                  {/* Interactive Preview Tab Switcher */}
                  <div
                    role="tablist"
                    aria-label="Preview modes"
                    className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/80 border border-slate-200"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === "note"}
                      onClick={() => setPreviewTab("note")}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        previewTab === "note"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-600 hover:text-slate-950"
                      }`}
                    >
                      {isBn ? "নমুনা নোট" : "Note Sheet"}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === "flashcards"}
                      onClick={() => setPreviewTab("flashcards")}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        previewTab === "flashcards"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-600 hover:text-slate-950"
                      }`}
                    >
                      {isBn ? "ফ্ল্যাশকার্ড" : "Flashcards"}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === "tracks"}
                      onClick={() => setPreviewTab("tracks")}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        previewTab === "tracks"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-600 hover:text-slate-950"
                      }`}
                    >
                      {isBn ? "মডিউল তালিকা" : "Modules"}
                    </button>
                  </div>
                </div>

                {/* Tab 1: Formatted Note Sheet */}
                {previewTab === "note" && (
                  <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                      <div>
                        <div className="text-xs text-slate-500 font-medium">
                          {isBn ? "গণিত · বীজগণিত" : "Mathematics · Algebra"}
                        </div>
                        <h4 className="text-base sm:text-lg font-bold text-slate-950 mt-0.5">
                          {isBn
                            ? "দ্বিঘাত সমীকরণের নিশ্চায়ক ও মূলের প্রকৃতি"
                            : "Quadratic Discriminant & Nature of Roots"}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={onStart}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        <span>{isBn ? "PDF হিসেবে নিন" : "Export PDF Inside"}</span>
                      </button>
                    </div>

                    <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
                      <p>
                        {isBn
                          ? "একটি আদর্শ দ্বিঘাত সমীকরণ ax² + bx + c = 0 (যেখানে a ≠ 0) এর মূলদ্বয় শ্রীধর আচার্যের সূত্র দ্বারা নির্ণীত হয়:"
                          : "For any standard quadratic equation ax² + bx + c = 0 where a ≠ 0, roots depend directly on the discriminant Δ = b² − 4ac:"}
                      </p>

                      <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-xs sm:text-sm text-slate-900 tabular-nums">
                        x = (−b ± √(b² − 4ac)) / 2a
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500">
                              <th className="py-2 pr-4 font-semibold">
                                {isBn ? "নিশ্চায়ক (Δ)" : "Discriminant"}
                              </th>
                              <th className="py-2 font-semibold">
                                {isBn ? "মূলের প্রকৃতি" : "Nature of Roots"}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-800">
                            <tr>
                              <td className="py-2.5 pr-4 font-semibold">Δ &gt; 0</td>
                              <td className="py-2.5 font-sans">
                                {isBn ? "দুটি ভিন্ন বাস্তব মূল" : "Two distinct real roots"}
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 pr-4 font-semibold">Δ = 0</td>
                              <td className="py-2.5 font-sans">
                                {isBn ? "দুটি সমান বাস্তব মূল" : "Two equal real roots"}
                              </td>
                            </tr>
                            <tr>
                              <td className="py-2.5 pr-4 font-semibold">Δ &lt; 0</td>
                              <td className="py-2.5 font-sans">
                                {isBn ? "জটিল অনুবন্ধী মূল" : "Complex conjugate roots"}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Interactive Click-to-Flip Flashcard */}
                {previewTab === "flashcards" && (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => setIsCardFlipped((prev) => !prev)}
                      className={`w-full text-left rounded-xl border p-6 sm:p-8 min-h-[220px] flex flex-col justify-between transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                        isCardFlipped
                          ? "bg-slate-900 border-slate-800 text-white"
                          : "bg-white border-slate-200 text-slate-900 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4 text-xs">
                        <span
                          className={
                            isCardFlipped ? "text-slate-300 font-medium" : "text-slate-500 font-medium"
                          }
                        >
                          {activeCard.topic} ·{" "}
                          {isCardFlipped
                            ? isBn
                              ? "উত্তর"
                              : "Answer"
                            : isBn
                            ? "প্রশ্ন"
                            : "Prompt"}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            isCardFlipped ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          <span>{isBn ? "উল্টাতে ক্লিক করুন" : "Click to flip"}</span>
                        </span>
                      </div>

                      <div className="py-6 text-center">
                        <p
                          className={`text-lg sm:text-xl font-bold tracking-tight ${
                            isCardFlipped ? "font-mono text-emerald-300" : "text-slate-950"
                          }`}
                        >
                          {isCardFlipped ? activeCard.back : activeCard.front}
                        </p>
                      </div>

                      <div
                        className={`text-xs font-mono tabular-nums ${
                          isCardFlipped ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {isBn
                          ? `কার্ড ${cardIndex + 1} / ${sampleFlashcards.length}`
                          : `Card ${cardIndex + 1} of ${sampleFlashcards.length}`}
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setCardIndex((prev) =>
                            prev === 0 ? sampleFlashcards.length - 1 : prev - 1
                          );
                          setIsCardFlipped(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>{isBn ? "পূর্ববর্তী" : "Previous"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCardIndex((prev) => (prev + 1) % sampleFlashcards.length);
                          setIsCardFlipped(false);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        <span>{isBn ? "পরবর্তী কার্ড" : "Next Card"}</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Tab 3: Study Hub Modules List */}
                {previewTab === "tracks" && (
                  <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200">
                    {[
                      {
                        icon: Calculator,
                        title: isBn ? "AI ডাউট সলভার" : "AI Doubt Solver",
                        detail: isBn
                          ? "ছবি বা টেক্সট প্রশ্নের ধাপে ধাপে সমাধান এবং প্র্যাকটিস কুইজ"
                          : "Photo & text problem breakdown with practice verification",
                      },
                      {
                        icon: BookOpen,
                        title: isBn ? "স্টাডি নোটস ও PDF এক্সপোর্ট" : "Notes Library & PDF Export",
                        detail: isBn
                          ? "অধ্যায়ভিত্তিক নোট সংরক্ষণ, সারাংশ তৈরি ও ফরমেটেড PDF ডাউনলোড"
                          : "Curated notes with key summaries and A4 PDF generation",
                      },
                      {
                        icon: Layers,
                        title: isBn ? "বোর্ড ও সরকারি চাকরি প্রস্তুতি" : "Board & Govt Job Vault",
                        detail: isBn
                          ? "বিগত বছরের প্রশ্নপত্র ও বিষয়ভিত্তিক প্রস্তুতি মডিউল"
                          : "Past board archives and competitive study notes",
                      },
                      {
                        icon: Video,
                        title: isBn ? "ভিডিও লেকচার ও কমিউনিটি" : "Video Lectures & Forum",
                        detail: isBn
                          ? "রেকর্ডেড ক্লাস, লাইভ সেশন ও শিক্ষকদের সাথে সরাসরি আলোচনা"
                          : "Structured video lessons paired with student Q&A threads",
                      },
                    ].map((mod) => {
                      const Icon = mod.icon;
                      return (
                        <div
                          key={mod.title}
                          className="p-4 sm:p-5 flex items-start justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="h-9 w-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 mt-0.5">
                              <Icon className="h-4 w-4" />
                            </div>
                            <div>
                              <h4 className="text-sm font-semibold text-slate-950">
                                {mod.title}
                              </h4>
                              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                                {mod.detail}
                              </p>
                            </div>
                          </div>
                          <CheckCircle2 className={`h-4 w-4 shrink-0 mt-1 ${accent.accentText}`} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: ACADEMIC TRACKS & DIRECT ENTRY */}
        <section id="tracks" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {isBn ? "অধ্যয়নের স্তর" : "Curriculum Tracks"}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                {isBn ? "আপনার লক্ষ্য অনুযায়ী প্রস্তুতি শুরু করুন" : "Choose your preparation track"}
              </h2>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isBn ? "অ্যাকাউন্টে প্রবেশ করুন" : "Open student portal"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {tracks.map((track) => (
              <div
                key={track.code}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-3">
                  <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
                    <span className="font-mono tabular-nums font-semibold text-slate-700">
                      {track.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{track.meta}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-950 leading-snug">
                    {track.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{track.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={onStart}
                  className="w-full py-2.5 px-4 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs sm:text-sm font-semibold text-slate-900 transition-colors flex items-center justify-between cursor-pointer"
                >
                  <span>{isBn ? "শুরু করুন" : "Start track"}</span>
                  <ArrowRight className="h-4 w-4 text-slate-500" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: CLOSING CONVERSION BAND */}
        <section
          id="about-portal"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20"
        >
          <div className="rounded-2xl bg-slate-900 text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="text-xs font-medium text-slate-300">
                {t.brandName || "Study Hub"} · {isBn ? "সম্পূর্ণ বাংলা ও ইংরেজি সাপোর্ট" : "English & Bengali Ready"}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
                {isBn
                  ? "আপনার সব নোটস, সমাধান ও রিভিশন শুরু হোক এখনই।"
                  : "Ready to organize your notes, drills, and daily study routine?"}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {isBn
                  ? "রেজিস্ট্রেশন বা লগইন করে স্টাডি হাব ওয়ার্কস্পেসে প্রবেশ করুন এবং প্রয়োজন অনুযায়ী নোট PDF আকারে সংরক্ষণ করুন।"
                  : "Sign in or create your student account in seconds to access notes, flashcards, video classes, and PDF exports."}
              </p>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={onStart}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                <span>{t.welcomeStartButton}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="font-semibold text-slate-800">{t.brandName || "Study Hub"}</div>
          <div>
            {isBn
              ? "ডেভেলপড বাই: দীপ্তাংশু মজুমদার"
              : "Developed by Diptanshu Mazumder"}
          </div>
        </div>
      </footer>
    </div>
  );
}
