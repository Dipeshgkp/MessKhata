"use client";

import React, { useState, useEffect } from "react";
import { Download, X, Sparkles, Smartphone } from "lucide-react";
import { MessKhataMark } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if dismissed previously in this session
    const isDismissed = sessionStorage.getItem("messkhata_pwa_dismissed") === "true";
    if (isDismissed) return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setIsVisible(false);
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      sessionStorage.setItem("messkhata_pwa_dismissed", "true");
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    sessionStorage.setItem("messkhata_pwa_dismissed", "true");
  };

  if (!isVisible) return null;

  return (
    <aside
      aria-label="App installation banner"
      className="fixed bottom-20 left-3 right-3 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-sm z-50 bg-[#0F5132] text-white p-4 rounded-2xl shadow-2xl border border-[#A7F3D0]/30 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center p-1.5 shrink-0 shadow-xs">
            <MessKhataMark size={32} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#A7F3D0]">
                PWA Application
              </span>
            </div>
            <h2 className="text-sm font-bold text-white leading-tight">
              Install MessKhata App
            </h2>
            <p className="text-[11px] text-[#E6F4EA] mt-0.5 leading-snug">
              Fast 1-tap skips, offline menu caching, and instant launch from home screen.
            </p>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="p-1 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={handleInstallClick}
          leftIcon={<Download className="w-3.5 h-3.5 text-[#0F5132]" />}
          className="flex-1 bg-white hover:bg-[#F2F4F7] text-[#0F5132] font-bold text-xs"
        >
          Add to Home Screen
        </Button>
        <button
          onClick={handleDismiss}
          className="px-2.5 py-1.5 text-xs text-white/80 hover:text-white font-medium"
        >
          Not Now
        </button>
      </div>
    </aside>
  );
}
