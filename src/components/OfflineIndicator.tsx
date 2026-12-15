import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { WifiOff, Wifi, RefreshCw } from "lucide-react";
import { Language } from "../lib/translations";

interface OfflineIndicatorProps {
  lang?: Language;
  variant?: "pill" | "banner" | "inline";
  onOpenOfflineVault?: () => void;
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== "undefined" ? navigator.onLine : true;
  });
  const [wasOffline, setWasOffline] = useState<boolean>(false);
  const [justReconnected, setJustReconnected] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (wasOffline) {
        setJustReconnected(true);
        const timer = setTimeout(() => {
          setJustReconnected(false);
          setWasOffline(false);
        }, 3000);
        return () => clearTimeout(timer);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
      setJustReconnected(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [wasOffline]);

  return { isOnline, justReconnected };
}

export default function OfflineIndicator({
  lang = "bn",
  variant = "pill",
  onOpenOfflineVault,
}: OfflineIndicatorProps) {
  const { isOnline, justReconnected } = useOnlineStatus();

  const isBn = lang === "bn";

  if (isOnline && !justReconnected) {
    return null;
  }

  if (variant === "pill") {
    return (
      <AnimatePresence>
        {(!isOnline || justReconnected) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-extrabold border shadow-3xs transition-all ${
              !isOnline
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
            }`}
            title={
              !isOnline
                ? isBn
                  ? "ইন্টারনেট সংযোগ বিচ্ছিন্ন (অফলাইন ভল্ট ব্যবহার করুন)"
                  : "Internet Disconnected (Use Offline Vault)"
                : isBn
                ? "ইন্টারনেট সংযোগ পুনরায় যুক্ত হয়েছে"
                : "Internet Restored"
            }
          >
            {!isOnline ? (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">
                  {isBn ? "অফলাইন মোড" : "Offline"}
                </span>
              </>
            ) : (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="truncate">
                  {isBn ? "সংযুক্ত হয়েছে" : "Connected"}
                </span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {(!isOnline || justReconnected) && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full overflow-hidden"
        >
          <div
            className={`w-full px-4 py-2 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold backdrop-blur-md border-b ${
              !isOnline
                ? "bg-amber-500/15 text-amber-900 border-amber-500/20"
                : "bg-emerald-500/15 text-emerald-800 border-emerald-500/20"
            }`}
          >
            {!isOnline ? (
              <>
                <span className="inline-flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {isBn
                      ? "আপনি অফলাইনে আছেন—ডাউনলোড করা ভিডিও, পিডিএফ ও কুইজ ইন্টারনেট ছাড়াই ব্যবহার করুন।"
                      : "You are offline. Access your downloaded videos, PDFs, and quizzes in the Offline Vault."}
                  </span>
                </span>
                {onOpenOfflineVault && (
                  <button
                    type="button"
                    onClick={onOpenOfflineVault}
                    className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isBn ? "অফলাইন লাইব্রেরি খুলুন" : "Open Offline Vault"}
                  </button>
                )}
              </>
            ) : (
              <>
                <Wifi className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {isBn
                    ? "ইন্টারনেট সংযোগ ফিরে এসেছে! ডেটা সিঙ্ক করা হচ্ছে..."
                    : "Internet connection restored! Syncing data..."}
                </span>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
