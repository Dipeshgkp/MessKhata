"use client";

import React, { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface GoogleSignInButtonProps {
  role?: "student" | "owner";
  next?: string;
  className?: string;
  label?: string;
}

export function GoogleSignInButton({
  role = "student",
  next,
  className,
  label = "Continue with Google",
}: GoogleSignInButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();
      const origin =
        typeof window !== "undefined" && window.location.origin
          ? window.location.origin
          : "";

      const queryParams = new URLSearchParams();
      if (role) queryParams.set("role", role);
      if (next) queryParams.set("next", next);

      const callbackUrl = `${origin}/auth/callback${
        queryParams.toString() ? `?${queryParams.toString()}` : ""
      }`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        setIsLoading(false);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || "Failed to initiate Google sign in.");
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className={cn(
          "w-full h-12 px-4 rounded-xl font-semibold text-sm text-[#1E293B]",
          "bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] hover:border-[#CBD5E1]",
          "shadow-xs focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20 focus:border-[#0F5132]",
          "flex items-center justify-center gap-3 transition-all select-none",
          "disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99]",
          className
        )}
      >
        {isLoading ? (
          <>
            <div className="w-4 h-4 border-2 border-[#0F5132] border-t-transparent rounded-full animate-spin shrink-0" />
            <span className="text-xs sm:text-sm text-[#64748B]">Connecting to Google...</span>
          </>
        ) : (
          <>
            <svg
              className="w-5 h-5 shrink-0"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span className="truncate">{label}</span>
          </>
        )}
      </button>
      {errorMessage && (
        <p className="text-[11px] text-[#DC2626] font-medium text-center mt-1.5">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
