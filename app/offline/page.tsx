"use client";

import React from "react";
import Link from "next/link";
import { WifiOff, RotateCcw, Home, ShieldCheck } from "lucide-react";
import { MessKhataLogo } from "@/components/brand/MessKhataLogo";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828] flex flex-col items-center justify-center p-4">
      <Card elevated className="max-w-md w-full p-6 sm:p-8 text-center space-y-6">
        <div className="flex justify-center">
          <MessKhataLogo size="md" withBadge />
        </div>

        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FEF3F2] border border-[#FECDCA] flex items-center justify-center text-[#B42318]">
          <WifiOff className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl sm:text-2xl font-black text-[#101828] tracking-tight">
            You&apos;re Currently Offline
          </h1>
          <p className="text-xs sm:text-sm text-[#475467] leading-relaxed">
            MessKhata requires an active internet connection to sync live meal skips and kitchen headcounts.
          </p>
        </div>

        <div className="p-3.5 bg-[#ECFDF3] border border-[#A7F3D0] rounded-xl text-left text-xs text-[#065F46] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
          <span>
            Any meal skips you marked while offline are safely queued locally and will sync automatically when your internet reconnects.
          </span>
        </div>

        <div className="space-y-2.5 pt-2">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => window.location.reload()}
            leftIcon={<RotateCcw className="w-4 h-4" />}
          >
            Retry Connection
          </Button>

          <Link href="/" className="block w-full">
            <Button variant="secondary" size="lg" className="w-full" leftIcon={<Home className="w-4 h-4" />}>
              Return Home
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
