import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Mail,
  ArrowRight,
  Calendar,
  Building,
  Crown,
  RefreshCw,
  AlertCircle,
  UserPlus,
  ShieldAlert,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  Key,
  LogIn,
  Phone,
  GraduationCap,
  BookOpen,
  Video,
  BrainCircuit,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import { StudentProfile } from "../types";
import AppLogo from "./AppLogo";
import { Language, TRANSLATIONS } from "../lib/translations";
import { ThemeConfig } from "../lib/themes";
import UserManualModal from "./UserManualModal";

interface StudentRegistrationProps {
  onRegister: (profile: StudentProfile) => void;
  lang: Language;
  theme: ThemeConfig;
}

export default function StudentRegistration({
  onRegister,
  lang,
  theme,
}: StudentRegistrationProps) {
  const t = TRANSLATIONS[lang];
  const isBengali = lang === "bn";

  // Active top-level mode: "login" or "signup"
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");

  // Login Form States
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Sign Up Form States (user creates their own password -> saved directly to DB)
  const [signupFullName, setSignupFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirmPassword, setSignupConfirmPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupPhone, setSignupPhone] = useState("");
  const [signupAge, setSignupAge] = useState("");
  const [signupInstitution, setSignupInstitution] = useState("");
  const [signupTargetExam, setSignupTargetExam] = useState(
    "Secondary / Higher Secondary"
  );
  const [isSigningUp, setIsSigningUp] = useState(false);

  // Direct Password Reset States (no OTP verification)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetDone, setResetDone] = useState(false);

  const [showManualModal, setShowManualModal] = useState(false);

  // Notice state
  const [notice, setNotice] = useState<{
    type: "rejected" | "not_found" | "error" | "success";
    title?: string;
    message: string;
  } | null>(null);

  const trimmedLoginEmail = (loginEmail || "").trim().toLowerCase();
  const isAdminLoginEmail =
    trimmedLoginEmail === "mazumderdiptanshu753@gmail.com";

  const handleTabSwitch = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setNotice(null);
    if (mode === "signup" && !signupEmail && loginEmail) {
      setSignupEmail(loginEmail);
    }
    if (mode === "login" && !loginEmail && signupEmail) {
      setLoginEmail(signupEmail);
    }
  };

  const openDirectResetModal = () => {
    setResetEmail(loginEmail || signupEmail || "");
    setResetNewPassword("");
    setResetError(null);
    setResetDone(false);
    setShowResetModal(true);
  };

  const handleDirectPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetNewPassword.trim()) return;
    setIsResetting(true);
    setResetError(null);
    try {
      const res = await fetch("/api/auth/reset-password-direct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: resetEmail.trim().toLowerCase(),
          newPassword: resetNewPassword.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setResetDone(true);
        setLoginEmail(resetEmail.trim().toLowerCase());
        setLoginPassword(resetNewPassword.trim());
      } else {
        setResetError(
          data.error ||
            (isBengali
              ? "পাসওয়ার্ড পরিবর্তন করা যায়নি।"
              : "Could not reset password.")
        );
      }
    } catch {
      setResetError(
        isBengali
          ? "নেটওয়ার্ক ত্রুটি। আবার চেষ্টা করুন।"
          : "Network error. Please try again."
      );
    } finally {
      setIsResetting(false);
    }
  };

  // Handle Login submission (verified directly against saved DB email + password)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (!trimmedLoginEmail) return;

    // 1. Official admin login
    if (isAdminLoginEmail) {
      if (!adminPasscode.trim()) {
        setNotice({
          type: "error",
          message: isBengali
            ? "প্রধান অ্যাডমিন অ্যাকাউন্টে প্রবেশ করতে পাসকোড দিন।"
            : "Admin security passcode is required to access the admin account.",
        });
        return;
      }

      setIsLoggingIn(true);
      try {
        const verifyRes = await fetch("/api/admin/verify-passcode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: trimmedLoginEmail,
            passcode: adminPasscode.trim(),
          }),
        });

        if (!verifyRes.ok) {
          const errData = await verifyRes.json().catch(() => ({}));
          setNotice({
            type: "error",
            message:
              errData?.error ||
              (isBengali
                ? "ভুল অ্যাডমিন পাসকোড! অনুগ্রহ করে সঠিক পাসকোড দিন।"
                : "Incorrect admin passcode!"),
          });
          setIsLoggingIn(false);
          return;
        }

        const adminProfile: StudentProfile = {
          fullName: "Diptanshu Mazumder (Official Admin)",
          email: "mazumderdiptanshu753@gmail.com",
          age: "24",
          institution: "Study Hub Official Administration",
          grade: "High School",
          preferredSubject: "Mathematics",
          registeredAt: new Date().toISOString(),
          avatarUrl: "👑",
          role: "Admin",
        };
        onRegister(adminProfile);
      } catch {
        setNotice({
          type: "error",
          message: isBengali
            ? "সার্ভার সংযোগ ত্রুটি। পুনরায় চেষ্টা করুন।"
            : "Server connection failed. Please try again.",
        });
      } finally {
        setIsLoggingIn(false);
      }
      return;
    }

    // 2. Regular student login verified directly against saved DB password
    if (!loginPassword.trim()) {
      setNotice({
        type: "error",
        message: isBengali
          ? "লগইন করার জন্য আপনার পাসওয়ার্ড দিন।"
          : "Please enter your password to log in.",
      });
      return;
    }

    setIsLoggingIn(true);
    try {
      const loginRes = await fetch("/api/auth/login-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedLoginEmail,
          password: loginPassword.trim(),
        }),
      });

      const data = await loginRes.json().catch(() => ({}));

      if (loginRes.ok && data.success && data.user) {
        onRegister(data.user);
        setIsLoggingIn(false);
        return;
      }

      if (loginRes.status === 403 || data.code === "SUSPENDED") {
        setNotice({
          type: "rejected",
          title: isBengali ? "অ্যাকাউন্ট স্থগিত" : "Account Suspended",
          message: isBengali
            ? "আপনার অ্যাকাউন্টটি অ্যাডমিন দ্বারা সাময়িকভাবে স্থগিত করা হয়েছে।"
            : "Your account has been suspended by the administrator.",
        });
      } else if (loginRes.status === 401 || data.code === "INVALID_PASSWORD") {
        setNotice({
          type: "error",
          message: isBengali
            ? "ভুল পাসওয়ার্ড! রেজিস্ট্রেশনের সময় আপনি যে পাসওয়ার্ড বানিয়েছিলেন, সেটিই দিন।"
            : "Incorrect password! Please enter the exact password you created during registration.",
        });
      } else if (loginRes.status === 404 || data.code === "NOT_FOUND") {
        setNotice({
          type: "not_found",
          title: isBengali ? "অ্যাকাউন্ট পাওয়া যায়নি" : "Account Not Found",
          message: isBengali
            ? "এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট পাওয়া যায়নি। SIGN UP অপশন থেকে সরাসরি রেজিস্ট্রেশন করুন।"
            : "No account was found for this email. Switch to the SIGN UP tab to register directly.",
        });
      } else {
        setNotice({
          type: "error",
          message:
            data?.error ||
            (isBengali
              ? "লগইন ব্যর্থ হয়েছে।"
              : "Login failed. Please try again."),
        });
      }
    } catch {
      setNotice({
        type: "error",
        message: isBengali
          ? "সার্ভার সংযোগে সমস্যা হয়েছে।"
          : "Connection error. Please try again.",
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handle Sign Up Submission (direct, user sets password -> saved in DB -> instant login)
  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const emailToUse = (signupEmail || "").trim().toLowerCase();
    const pwd = signupPassword.trim();
    const confirmPwd = signupConfirmPassword.trim();

    if (!signupFullName.trim() || !emailToUse || !pwd) {
      setNotice({
        type: "error",
        message: isBengali
          ? "সম্পূর্ণ নাম, ইমেইল ঠিকানা এবং পাসওয়ার্ড আবশ্যক।"
          : "Full name, email address, and password are required.",
      });
      return;
    }

    if (pwd.length < 4) {
      setNotice({
        type: "error",
        message: isBengali
          ? "পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।"
          : "Password must be at least 4 characters long.",
      });
      return;
    }

    if (pwd !== confirmPwd) {
      setNotice({
        type: "error",
        message: isBengali
          ? "পাসওয়ার্ড দুটি মেলেনি! একই পাসওয়ার্ড দুইবার লিখুন।"
          : "Passwords do not match! Please type the same password twice.",
      });
      return;
    }

    setIsSigningUp(true);
    try {
      const res = await fetch("/api/auth/register-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailToUse,
          fullName: signupFullName.trim(),
          password: pwd,
          phone: signupPhone.trim(),
          institution: signupInstitution.trim(),
          age: signupAge.trim(),
          targetExam: signupTargetExam,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        onRegister(data.user);
      } else {
        setNotice({
          type: "error",
          message:
            data?.error ||
            (isBengali ? "রেজিস্ট্রেশন ব্যর্থ হয়েছে।" : "Registration failed."),
        });
      }
    } catch {
      setNotice({
        type: "error",
        message: isBengali
          ? "নেটওয়ার্ক ত্রুটি।"
          : "Network error. Please try again.",
      });
    } finally {
      setIsSigningUp(false);
    }
  };

  return (
    <div className="w-full flex items-center justify-center py-2 px-1 sm:py-6 sm:px-4">
      <div
        className={`w-full max-w-md md:max-w-4xl lg:max-w-5xl ${theme.bgCard} rounded-3xl border ${theme.borderCard} shadow-2xl overflow-hidden transition-all duration-300 relative mx-auto flex flex-col md:flex-row`}
      >
        {/* Left Side: Desktop Feature & Brand Showcase Panel */}
        <div
          className={`hidden md:flex md:w-5/12 lg:w-5/12 flex-col justify-between p-7 lg:p-9 bg-gradient-to-br ${theme.heroGradient} border-b md:border-b-0 md:border-r ${theme.borderCard} relative overflow-hidden text-slate-900 shrink-0`}
        >
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/40 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-teal-200/50 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-xl bg-white/80 dark:bg-white/90 backdrop-blur-md px-3.5 py-1 text-xs font-black text-slate-900 border border-white/50 shadow-xs select-none">
              <AppLogo
                size="sm"
                className="bg-transparent shadow-none h-4 w-4"
              />
              <span>STUDY HUB ACADEMIC PORTAL</span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl lg:text-3xl font-black tracking-tight leading-tight text-slate-950">
                {isBengali
                  ? "স্মার্ট পড়াশোনা, নিশ্চিত সাফল্য 🚀"
                  : "Empowering Your Academic Journey 🚀"}
              </h1>
              <p className="text-xs lg:text-sm text-slate-800 font-semibold leading-relaxed">
                {isBengali
                  ? "AI ডাউট সলভার, ভিডিও লেকচার, বিষয়ভিত্তিক স্টাডি নোটস ও ইন্টারঅ্যাক্টিভ ফ্ল্যাশকার্ড—নিজের ইমেইল ও পাসওয়ার্ড দিয়ে সরাসরি প্রবেশ করুন।"
                  : "All-in-one student workspace featuring AI Doubt Solver, Video Lectures, Curated Notes & Flashcards—sign up with your own password and start immediately."}
              </p>
            </div>

            <div className="pt-2 space-y-2.5">
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/60 backdrop-blur-xs border border-white/40">
                <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <BrainCircuit className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-950">
                    {isBengali ? "AI ডাউট সলভার" : "AI Doubt Solver"}
                  </h4>
                  <p className="text-[11px] font-medium text-slate-700">
                    {isBengali
                      ? "ধাপে ধাপে দ্রুত সমাধান ও ব্যাখ্যা"
                      : "Instant step-by-step problem solver"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/60 backdrop-blur-xs border border-white/40">
                <div className="h-8 w-8 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-950">
                    {isBengali ? "ডিজিটাল স্টাডি ডেস্ক" : "Curated Study Vault"}
                  </h4>
                  <p className="text-[11px] font-medium text-slate-700">
                    {isBengali
                      ? "বিষয়ভিত্তিক নোটস, PDF ও ফ্ল্যাশকার্ড"
                      : "Smart study notes, PDF export & flashcards"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/60 backdrop-blur-xs border border-white/40">
                <div className="h-8 w-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Video className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-950">
                    {isBengali
                      ? "ভিডিও লেকচার ও ক্লাস"
                      : "Video Lectures & Classes"}
                  </h4>
                  <p className="text-[11px] font-medium text-slate-700">
                    {isBengali
                      ? "রেকর্ডেড ও লাইভ ডাউট ক্লিয়ারিং"
                      : "High-quality academic lessons"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Official Contact Details */}
          <div className="relative z-10 mt-6 pt-4 border-t border-slate-900/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-700">
                {isBengali
                  ? "অফিসিয়াল যোগাযোগ ও সহায়তা"
                  : "Official Contact Details"}
              </span>
              <span className="text-[10px] font-bold text-slate-600">
                {isBengali ? "স্টাডি হাব ডেস্ক" : "Study Hub Desk"}
              </span>
            </div>

            <div className="rounded-2xl bg-white/70 backdrop-blur-sm border border-white/60 p-3 space-y-2 shadow-xs">
              <a
                href="mailto:mazumderdiptanshu753@gmail.com"
                className="flex items-center gap-2.5 p-1.5 -m-1.5 rounded-xl hover:bg-white/80 transition-colors group"
              >
                <div className="h-8 w-8 rounded-lg bg-indigo-600/10 text-indigo-700 flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {isBengali ? "অফিসিয়াল ইমেইল" : "Official Support Email"}
                  </div>
                  <div className="text-xs font-black text-slate-900 group-hover:text-indigo-700 truncate">
                    mazumderdiptanshu753@gmail.com
                  </div>
                </div>
              </a>

              <div className="border-t border-slate-900/10" />

              <a
                href="https://whatsapp.com/channel/0029Vb1P2j7I7Be9V3bV0g0Z"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-1.5 -m-1.5 rounded-xl hover:bg-white/80 transition-colors group"
              >
                <div className="h-8 w-8 rounded-lg bg-emerald-600/10 text-emerald-700 flex items-center justify-center shrink-0">
                  <MessageCircle className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {isBengali ? "হোয়াটসঅ্যাপ চ্যানেল" : "Official WhatsApp Channel"}
                  </div>
                  <div className="text-xs font-black text-slate-900 group-hover:text-emerald-700 flex items-center gap-1">
                    <span className="truncate">
                      {isBengali
                        ? "স্টাডি হাব চ্যানেলে যুক্ত হোন"
                        : "Join Study Hub Channel"}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                  </div>
                </div>
              </a>

              <div className="border-t border-slate-900/10" />

              <a
                href="tel:90062828691"
                className="flex items-center gap-2.5 p-1.5 -m-1.5 rounded-xl hover:bg-white/80 transition-colors group"
              >
                <div className="h-8 w-8 rounded-lg bg-teal-600/10 text-teal-700 flex items-center justify-center shrink-0">
                  <Phone className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {isBengali ? "যোগাযোগের নম্বর" : "Contact Number"}
                  </div>
                  <div className="text-xs font-black text-slate-900 group-hover:text-teal-700 tracking-wide">
                    90062828691
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Right Side: Direct Authentication Panel */}
        <div className="w-full md:w-7/12 lg:w-7/12 flex flex-col justify-between">
          {/* Mobile Header Brand Banner */}
          <div
            className={`md:hidden bg-gradient-to-r ${theme.heroGradient} px-4 py-3.5 sm:px-6 sm:py-4.5 text-slate-900 text-center relative overflow-hidden border-b ${theme.borderCard}`}
          >
            <div className="relative z-10 flex flex-col items-center gap-1">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-teal-500/10 px-2.5 py-0.5 text-[9px] sm:text-xs font-black text-teal-900 border border-teal-500/20 select-none">
                <AppLogo
                  size="sm"
                  className="bg-transparent shadow-none h-4 w-4"
                />
                <span>{isBengali ? "স্টাডি হাব পোর্টাল" : "Study Hub Portal"}</span>
              </div>

              <h1 className="text-base sm:text-lg font-black tracking-tight leading-tight text-slate-950 mt-0.5">
                {authMode === "login"
                  ? isBengali
                    ? "স্টাডি হাবে লগইন করুন"
                    : "Log In to Study Hub"
                  : isBengali
                  ? "নতুন শিক্ষার্থী রেজিস্ট্রেশন"
                  : "Student Sign Up"}
              </h1>

              <p className="text-[10px] sm:text-[11px] text-slate-800 max-w-xs font-bold leading-tight">
                {authMode === "login"
                  ? isBengali
                    ? "আপনার ইমেইল ও পাসওয়ার্ড দিয়ে সরাসরি লগইন করুন"
                    : "Enter your email and password to access your study desk"
                  : isBengali
                  ? "নিজের পাসওয়ার্ড সেট করে সরাসরি অ্যাকাউন্ট তৈরি করুন"
                  : "Create your own password and enter immediately"}
              </p>
            </div>
          </div>

          {/* Desktop Form Header */}
          <div className="hidden md:block p-6 lg:p-7 pb-2 border-b border-slate-200/60 dark:border-slate-800/60">
            <h2
              className={`text-xl lg:text-2xl font-black ${theme.textHeading} tracking-tight`}
            >
              {authMode === "login"
                ? isBengali
                  ? "স্টাডি হাবে লগইন করুন"
                  : "Sign In to Study Hub"
                : isBengali
                ? "নতুন শিক্ষার্থী রেজিস্ট্রেশন"
                : "Create Student Account"}
            </h2>
            <p className={`text-xs ${theme.textMuted} font-semibold mt-1`}>
              {authMode === "login"
                ? isBengali
                  ? "আপনার নিবন্ধিত ইমেইল ও সেট করা পাসওয়ার্ড দিয়ে লগইন করুন।"
                  : "Enter your registered email and password to continue."
                : isBengali
                ? "নিজের পছন্দমতো পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি করুন—সাথে সাথে ডাটাবেসে সেভ হবে।"
                : "Choose your own password to create your account—saved directly to the database."}
            </p>
          </div>

          {/* Form Container */}
          <div className="p-4 sm:p-6 lg:p-7 space-y-4 flex-1">
            {/* Segmented Control: LOG IN | SIGN UP */}
            <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 shadow-inner">
              <button
                type="button"
                onClick={() => handleTabSwitch("login")}
                className={`py-2 text-xs sm:text-sm font-black rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  authMode === "login"
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/80 dark:border-slate-700"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <LogIn className="h-4 w-4" />
                <span>LOG IN</span>
              </button>
              <button
                type="button"
                onClick={() => handleTabSwitch("signup")}
                className={`py-2 text-xs sm:text-sm font-black rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  authMode === "signup"
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/80 dark:border-slate-700"
                    : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                <span>SIGN UP</span>
              </button>
            </div>

            {/* Interactive Notices */}
            <AnimatePresence>
              {notice && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className={`p-3 rounded-xl border text-xs ${
                    notice.type === "rejected"
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-300"
                      : notice.type === "not_found"
                      ? "bg-blue-500/10 border-blue-500/30 text-blue-900 dark:text-blue-300"
                      : notice.type === "success"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-300"
                      : "bg-red-500/10 border-red-500/30 text-red-900 dark:text-red-300"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {notice.type === "rejected" && (
                      <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                    )}
                    {notice.type === "not_found" && (
                      <AlertCircle className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
                    )}
                    {notice.type === "error" && (
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                    )}
                    {notice.type === "success" && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                    )}

                    <div className="space-y-1.5 flex-1 text-left">
                      {notice.title && (
                        <p className="font-black text-xs">{notice.title}</p>
                      )}
                      <p className="font-semibold leading-relaxed text-[11px] sm:text-xs">
                        {notice.message}
                      </p>

                      {notice.type === "not_found" && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => handleTabSwitch("signup")}
                            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-black transition cursor-pointer flex items-center gap-1 shadow-xs"
                          >
                            <UserPlus className="h-3 w-3" />
                            <span>
                              {isBengali
                                ? "এখনই SIGN UP করুন"
                                : "Switch to SIGN UP"}
                            </span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* TAB 1: LOG IN VIEW */}
            {authMode === "login" && (
              <motion.div
                key="login-tab"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="space-y-3.5"
              >
                <form
                  onSubmit={handleLoginSubmit}
                  className="space-y-3.5 text-left"
                >
                  {/* Email Address (always visible) */}
                  <div className="space-y-1">
                    <label
                      className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                    >
                      {isBengali ? "ইমেইল ঠিকানা *" : "Email Address *"}
                    </label>
                    <div className="relative">
                      <Mail
                        className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${theme.textMuted}`}
                      />
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="student@example.com"
                        className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-3 h-11 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                      />
                    </div>
                  </div>

                  {isAdminLoginEmail ? (
                    <div className="space-y-1.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                      <label className="text-[10px] font-black text-amber-900 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Crown className="h-3.5 w-3.5 text-amber-600" />
                        <span>
                          {isBengali
                            ? "অ্যাডমিন সিকিউরিটি পাসকোড *"
                            : "Admin Security Passcode *"}
                        </span>
                      </label>
                      <div className="relative">
                        <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-amber-600" />
                        <input
                          type={showPasscode ? "text" : "password"}
                          required
                          value={adminPasscode}
                          onChange={(e) => setAdminPasscode(e.target.value)}
                          placeholder={
                            isBengali
                              ? "গোপন অ্যাডমিন পাসকোড লিখুন..."
                              : "Enter secret admin passcode..."
                          }
                          className="w-full rounded-xl border border-amber-500/40 bg-white/90 dark:bg-slate-900/90 pl-9 pr-10 h-10 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 font-black outline-hidden focus:border-amber-600"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasscode(!showPasscode)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                        >
                          {showPasscode ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <label
                        className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                      >
                        {isBengali ? "পাসওয়ার্ড *" : "Password *"}
                      </label>
                      <div className="relative">
                        <Lock
                          className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${theme.textMuted}`}
                        />
                        <input
                          type={showLoginPassword ? "text" : "password"}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-10 h-11 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowLoginPassword((prev) => !prev)
                          }
                          className={`absolute right-3 top-1/2 -translate-y-1/2 ${theme.textMuted} hover:text-indigo-500 cursor-pointer`}
                          aria-label={
                            showLoginPassword ? "Hide password" : "Show password"
                          }
                        >
                          {showLoginPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-1">
                    {isAdminLoginEmail ? (
                      <button
                        type="submit"
                        disabled={isLoggingIn || !adminPasscode.trim()}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl h-11 text-xs font-black tracking-wider uppercase shadow-md bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 hover:from-amber-700 hover:to-orange-700 text-white transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isLoggingIn ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <Crown className="h-4 w-4" />
                        )}
                        <span>
                          {isBengali
                            ? "অ্যাডমিন প্যানেলে প্রবেশ করুন 👑"
                            : "Log In to Admin Panel 👑"}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={
                          isLoggingIn ||
                          !loginEmail.trim() ||
                          !loginPassword.trim()
                        }
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl h-11 text-xs font-black tracking-wider uppercase shadow-md bg-gradient-to-r from-indigo-600 via-blue-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 text-white transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                      >
                        {isLoggingIn ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <LogIn className="h-4 w-4" />
                        )}
                        <span>{isBengali ? "লগইন করুন 🚀" : "Log In 🚀"}</span>
                      </button>
                    )}
                  </div>

                  {!isAdminLoginEmail && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={openDirectResetModal}
                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        {isBengali
                          ? "পাসওয়ার্ড পরিবর্তন / রিসেট করুন 🔑"
                          : "Forgot / Reset Password? 🔑"}
                      </button>
                    </div>
                  )}
                </form>

                {/* Bottom switch to Sign Up */}
                <div className="pt-2 text-center text-xs border-t border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-500 font-semibold">
                    {isBengali
                      ? "নতুন শিক্ষার্থী? অ্যাকাউন্ট নেই? "
                      : "Don't have an account yet? "}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTabSwitch("signup")}
                    className="font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer ml-1 inline-flex items-center gap-1"
                  >
                    <span>SIGN UP</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* TAB 2: DIRECT SIGN UP VIEW */}
            {authMode === "signup" && (
              <motion.div
                key="signup-tab"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="space-y-3.5"
              >
                <form
                  onSubmit={handleSignUpSubmit}
                  className="space-y-2.5 text-left"
                >
                  {/* Full Name */}
                  <div className="space-y-1">
                    <label
                      className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                    >
                      {t.regFullNameLabel}
                    </label>
                    <div className="relative">
                      <User
                        className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${theme.textMuted}`}
                      />
                      <input
                        type="text"
                        required
                        value={signupFullName}
                        onChange={(e) => setSignupFullName(e.target.value)}
                        placeholder={
                          isBengali
                            ? "যেমন: দীপ্তাংশু মজুমদার"
                            : "e.g. Diptanshu Mazumder"
                        }
                        className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-3 h-9 sm:h-10 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                      />
                    </div>
                  </div>

                  {/* Email Address */}
                  <div className="space-y-1">
                    <label
                      className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                    >
                      {isBengali ? "ইমেইল ঠিকানা *" : "Email Address *"}
                    </label>
                    <div className="relative">
                      <Mail
                        className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${theme.textMuted}`}
                      />
                      <input
                        type="email"
                        required
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        placeholder="student@example.com"
                        className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-3 h-9 sm:h-10 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                      />
                    </div>
                  </div>

                  {/* Create Password & Confirm Password */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label
                        className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                      >
                        {isBengali ? "নতুন পাসওয়ার্ড বানান *" : "Create Password *"}
                      </label>
                      <div className="relative">
                        <Lock
                          className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${theme.textMuted}`}
                        />
                        <input
                          type={showSignupPassword ? "text" : "password"}
                          required
                          minLength={4}
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          placeholder={
                            isBengali ? "কমপক্ষে ৪ অক্ষর" : "Min 4 characters"
                          }
                          className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-9 h-9 sm:h-10 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowSignupPassword((prev) => !prev)
                          }
                          className={`absolute right-3 top-1/2 -translate-y-1/2 ${theme.textMuted} hover:text-indigo-500 cursor-pointer`}
                          aria-label={
                            showSignupPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          {showSignupPassword ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                      >
                        {isBengali
                          ? "পাসওয়ার্ড নিশ্চিত করুন *"
                          : "Confirm Password *"}
                      </label>
                      <div className="relative">
                        <Lock
                          className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${theme.textMuted}`}
                        />
                        <input
                          type={showSignupPassword ? "text" : "password"}
                          required
                          minLength={4}
                          value={signupConfirmPassword}
                          onChange={(e) =>
                            setSignupConfirmPassword(e.target.value)
                          }
                          placeholder="••••••••"
                          className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-3 h-9 sm:h-10 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Age & Phone */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label
                        className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                      >
                        {t.regAgeLabel}
                      </label>
                      <div className="relative">
                        <Calendar
                          className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${theme.textMuted}`}
                        />
                        <input
                          type="number"
                          required
                          value={signupAge}
                          onChange={(e) => setSignupAge(e.target.value)}
                          placeholder="e.g. 17"
                          className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-3 h-9 sm:h-10 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                      >
                        {isBengali
                          ? "ফোন নম্বর (ঐচ্ছিক)"
                          : "Phone Number (Optional)"}
                      </label>
                      <div className="relative">
                        <Phone
                          className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${theme.textMuted}`}
                        />
                        <input
                          type="tel"
                          value={signupPhone}
                          onChange={(e) => setSignupPhone(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-3 h-9 sm:h-10 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* School / College Name */}
                  <div className="space-y-1">
                    <label
                      className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                    >
                      {t.regInstitutionLabel}
                    </label>
                    <div className="relative">
                      <Building
                        className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${theme.textMuted}`}
                      />
                      <input
                        type="text"
                        required
                        value={signupInstitution}
                        onChange={(e) => setSignupInstitution(e.target.value)}
                        placeholder={t.regInstitutionPlaceholder}
                        className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-3 h-9 sm:h-10 text-xs ${theme.textMain} placeholder-slate-400 outline-hidden focus:border-indigo-500 font-semibold`}
                      />
                    </div>
                  </div>

                  {/* Target Exam / Class */}
                  <div className="space-y-1">
                    <label
                      className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                    >
                      {isBengali
                        ? "টার্গেট পরীক্ষা বা শ্রেণি *"
                        : "Target Goal / Exam *"}
                    </label>
                    <div className="relative">
                      <GraduationCap
                        className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${theme.textMuted}`}
                      />
                      <select
                        value={signupTargetExam}
                        onChange={(e) => setSignupTargetExam(e.target.value)}
                        className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-9 pr-3 h-9 sm:h-10 text-xs ${theme.textMain} outline-hidden focus:border-indigo-500 font-semibold cursor-pointer`}
                      >
                        <option value="Secondary / Higher Secondary">
                          Secondary / Higher Secondary (Class 9-12)
                        </option>
                        <option value="HSC / Alim Board Exam">
                          HSC / Alim Board Exam
                        </option>
                        <option value="University Admission">
                          University Admission
                        </option>
                        <option value="Medical / Engineering Entrance">
                          Medical / Engineering Entrance
                        </option>
                        <option value="Govt Job Prep (BCS / Bank)">
                          Govt Job Prep (BCS / Bank)
                        </option>
                        <option value="General Studies">General Studies</option>
                      </select>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={
                        isSigningUp ||
                        !signupFullName.trim() ||
                        !signupEmail.trim() ||
                        !signupPassword.trim() ||
                        !signupConfirmPassword.trim() ||
                        !signupInstitution.trim()
                      }
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl h-11 text-xs font-black tracking-wider uppercase shadow-md bg-gradient-to-r from-teal-600 via-indigo-600 to-purple-600 hover:from-teal-700 hover:to-purple-700 text-white transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                    >
                      {isSigningUp ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserPlus className="h-4 w-4" />
                      )}
                      <span>
                        {isBengali
                          ? "রেজিস্ট্রেশন ও লগইন করুন 🚀"
                          : "Register & Log In 🚀"}
                      </span>
                    </button>
                  </div>
                </form>

                {/* Bottom switch to Log In */}
                <div className="pt-2 text-center text-xs border-t border-slate-200/60 dark:border-slate-800">
                  <span className="text-slate-500 font-semibold">
                    {isBengali
                      ? "পূর্বেই অ্যাকাউন্ট তৈরি করেছেন? "
                      : "Already have an account? "}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTabSwitch("login")}
                    className="font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer ml-1 inline-flex items-center gap-1"
                  >
                    <span>LOG IN</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Mobile Official Contact Strip */}
          <div className="md:hidden px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <a
              href="mailto:mazumderdiptanshu753@gmail.com"
              className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 hover:text-indigo-600 truncate"
            >
              <Mail className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
              <span className="truncate">mazumderdiptanshu753@gmail.com</span>
            </a>
            <div className="flex items-center gap-3 shrink-0">
              <a
                href="tel:90062828691"
                className="inline-flex items-center gap-1 font-bold text-teal-700 dark:text-teal-400 hover:underline shrink-0"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>90062828691</span>
              </a>
              <a
                href="https://whatsapp.com/channel/0029Vb1P2j7I7Be9V3bV0g0Z"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{isBengali ? "হোয়াটসঅ্যাপ" : "WhatsApp"}</span>
              </a>
            </div>
          </div>

          {/* Security Footer */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setShowManualModal(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {isBengali
                  ? "📖 ব্যবহারকারী নির্দেশিকা (User Manual PDF)"
                  : "📖 User Manual (PDF Guide)"}
              </span>
            </button>
            <div className="text-[9px] font-black tracking-widest text-slate-500 uppercase">
              Developed by DIPTANSHU MAZUMDER
            </div>
          </div>
        </div>

        {/* Direct Password Reset Modal (No OTP / No Verification) */}
        <AnimatePresence>
          {showResetModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
            >
              <motion.div
                initial={{ scale: 0.95, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 10 }}
                className={`w-full max-w-md p-6 rounded-3xl ${theme.bgCard} border ${theme.borderCard} shadow-2xl space-y-4 text-left`}
              >
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <h3
                    className={`text-base font-black ${theme.textHeading} flex items-center gap-2`}
                  >
                    <Key className="h-4 w-4 text-indigo-600" />
                    {isBengali ? "নতুন পাসওয়ার্ড সেট করুন" : "Reset Password"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {resetError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-bold text-rose-600">
                    {resetError}
                  </div>
                )}

                {resetDone ? (
                  <div className="space-y-4 text-center py-2">
                    <div className="h-12 w-12 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {isBengali
                        ? "আপনার নতুন পাসওয়ার্ড ডাটাবেসে সেভ করা হয়েছে!"
                        : "Your new password has been saved to the database!"}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetModal(false);
                        setAuthMode("login");
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
                    >
                      {isBengali ? "লগইনে ফিরে যান" : "Back to Log In"}
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleDirectPasswordReset}
                    className="space-y-3.5"
                  >
                    <p className={`text-xs ${theme.textMuted} font-medium`}>
                      {isBengali
                        ? "আপনার নিবন্ধিত ইমেইল এবং নতুন পাসওয়ার্ড লিখুন। কোনো ওটিপি ছাড়াই পাসওয়ার্ড ডাটাবেসে আপডেট হয়ে যাবে।"
                        : "Enter your registered email and set a new password directly—no OTP needed."}
                    </p>

                    <div className="space-y-1">
                      <label
                        className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                      >
                        {isBengali ? "ইমেইল ঠিকানা *" : "Registered Email *"}
                      </label>
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="student@example.com"
                        className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} px-3.5 h-10 text-xs ${theme.textMain} outline-hidden focus:border-indigo-500 font-semibold`}
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        className={`text-[10px] font-extrabold ${theme.textHeading} uppercase tracking-wider block`}
                      >
                        {isBengali ? "নতুন পাসওয়ার্ড *" : "New Password *"}
                      </label>
                      <div className="relative">
                        <input
                          type={showResetPassword ? "text" : "password"}
                          required
                          minLength={4}
                          value={resetNewPassword}
                          onChange={(e) => setResetNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className={`w-full rounded-xl border ${theme.borderCard} ${theme.bgPage} pl-3.5 pr-9 h-10 text-xs ${theme.textMain} outline-hidden focus:border-indigo-500 font-semibold`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowResetPassword((prev) => !prev)
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500 cursor-pointer"
                        >
                          {showResetPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="pt-1 flex gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowResetModal(false)}
                        className={`flex-1 py-2.5 px-4 rounded-xl border ${theme.borderCard} text-xs font-bold ${theme.textMain} hover:bg-slate-500/10 cursor-pointer`}
                      >
                        {isBengali ? "বাতিল" : "Cancel"}
                      </button>
                      <button
                        type="submit"
                        disabled={
                          isResetting ||
                          !resetEmail.trim() ||
                          !resetNewPassword.trim()
                        }
                        className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                      >
                        {isResetting
                          ? isBengali
                            ? "সেভ হচ্ছে..."
                            : "Saving..."
                          : isBengali
                          ? "পাসওয়ার্ড সেভ করুন"
                          : "Save Password"}
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* User Manual Modal */}
        <UserManualModal
          isOpen={showManualModal}
          onClose={() => setShowManualModal(false)}
          lang={lang}
        />
      </div>
    </div>
  );
}
