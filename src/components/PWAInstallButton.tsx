import React, { useState } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { Language } from "../lib/translations";

interface PWAInstallButtonProps {
  lang?: Language;
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang = "en",
  compact = false,
  className = "",
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const isBn = lang === "bn";

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs ${
          compact ? "px-3 py-1.5 text-[11px]" : "px-4 py-2 text-xs"
        } ${className}`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>{isBn ? "অ্যাপ ইনস্টল করুন" : "Install App"}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? "px-2.5 py-1.5 text-[11px]" : "px-3.5 py-2 text-xs"
          } ${className}`}
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0" />
          <span>{isBn ? "iPhone-এ ইনস্টল" : "Install on iOS"}</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  {isBn
                    ? "iPhone / iPad-এ Study Hub ইনস্টল করুন"
                    : "Install Study Hub on iPhone / iPad"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs text-slate-600 list-decimal pl-4 leading-relaxed">
                <li>
                  {isBn
                    ? "Safari ব্রাউজারের নিচে Share (শেয়ার) আইকনে ট্যাপ করুন।"
                    : "Tap the Share icon in the Safari toolbar."}
                </li>
                <li>
                  {isBn
                    ? "নিচে স্ক্রল করে Add to Home Screen সিলেক্ট করুন।"
                    : "Scroll down and tap Add to Home Screen."}
                </li>
                <li>
                  {isBn
                    ? "এরপর ইন্টারনেট ছাড়াই ডাউনলোড করা নোট, ভিডিও ও কুইজ ব্যবহার করতে পারবেন।"
                    : "Launch Study Hub anytime from your home screen with offline access."}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                {isBn ? "বুঝেছি" : "Got it"}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
