"use client";

import React, { useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { KitchenMealRecord } from "@/lib/domain/kitchen";
import { useLanguage } from "@/components/providers/LanguageProvider";

interface OverrideModalProps {
  isOpen: boolean;
  onClose: () => void;
  meal: KitchenMealRecord | null;
  onSaveOverride: (params: {
    mealId: string;
    newStatus: "expected" | "eaten" | "skipped" | "no_show";
    overrideNote: string;
  }) => void;
}

export function OverrideModal({
  isOpen,
  onClose,
  meal,
  onSaveOverride,
}: OverrideModalProps) {
  const { t, language } = useLanguage();
  const [newStatus, setNewStatus] = useState<"expected" | "eaten" | "skipped" | "no_show">(
    meal?.status || "expected"
  );
  const [overrideNote, setOverrideNote] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideNote.trim()) {
      setError(
        language === "hi"
          ? "कृपया स्थिति बदलने का कारण लिखें।"
          : language === "mr"
          ? "कृपया स्थिती बदलण्याचे कारण लिहा."
          : "Please enter a mandatory override reason for audit records."
      );
      return;
    }
    if (!meal) return;

    onSaveOverride({
      mealId: meal.id,
      newStatus,
      overrideNote: overrideNote.trim(),
    });
    setOverrideNote("");
    setError("");
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        language === "hi"
          ? "अंतिम समय के बाद स्थिति बदलाव"
          : language === "mr"
          ? "अंतिम वेळेनंतर स्थिती बदल"
          : "Post-Cutoff Owner Override"
      }
      description={
        language === "hi"
          ? `${meal?.name || "सदस्य"} के भोजन की स्थिति बदलें`
          : language === "mr"
          ? `${meal?.name || "सभासद"} च्या जेवणाची स्थिती बदला`
          : `Adjust meal status for ${meal?.name} after cutoff lock.`
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="p-3 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#78350F] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
          <span>
            {language === "hi"
              ? "अंतिम समय समाप्त हो चुका है। थाली की स्थिति में बदलाव के लिए कारण लिखना अनिवार्य है।"
              : language === "mr"
              ? "अंतिम वेळ संपलेली आहे. ताटाच्या स्थितीत बदल करण्यासाठी कारण नोंदवणे अनिवार्य आहे."
              : "Cutoff time has passed. Any adjustment to plate status requires an audit reason stored in the database."}
          </span>
        </div>

        <Select
          label={
            language === "hi"
              ? "नई स्थिति चुनें"
              : language === "mr"
              ? "नवीन स्थिती निवडा"
              : "Change Status To"
          }
          value={newStatus}
          onChange={(e) => setNewStatus(e.target.value as any)}
          options={[
            {
              value: "expected",
              label:
                language === "hi"
                  ? "खाने वाले (थाली तैयार करें)"
                  : language === "mr"
                  ? "जेवणारे (ताट तयार करा)"
                  : "Expected (Prepare plate)",
            },
            {
              value: "eaten",
              label:
                language === "hi"
                  ? "खाना खाया दर्ज करें"
                  : language === "mr"
                  ? "जेवले नोंदवा"
                  : "Mark Eaten (Delivered)",
            },
            {
              value: "skipped",
              label:
                language === "hi"
                  ? "छुट्टी दर्ज करें (₹0 शुल्क)"
                  : language === "mr"
                  ? "सुट्टी नोंदवा (₹० शुल्क)"
                  : "Mark Skipped (₹0 charged)",
            },
            {
              value: "no_show",
              label:
                language === "hi"
                  ? "उपस्थित नहीं (थाली बनी पर नहीं खाया)"
                  : language === "mr"
                  ? "उपस्थित नाही (ताट बनवले पण जेवले नाही)"
                  : "No-Show (Prepared but did not eat)",
            },
          ]}
        />

        <Input
          label={
            language === "hi"
              ? "बदलाव का कारण (अनिवार्य)"
              : language === "mr"
              ? "बदलाचे कारण (अनिवार्य)"
              : "Mandatory Reason Note"
          }
          placeholder={
            language === "hi"
              ? "उदा. छात्र का फोन आया, 15 मिनट देरी से आएगा"
              : language === "mr"
              ? "उदा. विद्यार्थ्याने फोन केला, १५ मिनिटे उशीर होईल"
              : "e.g. Student called on phone, arriving 15m late"
          }
          value={overrideNote}
          onChange={(e) => {
            setOverrideNote(e.target.value);
            setError("");
          }}
          error={error}
          required
          autoFocus
        />

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <Button type="button" variant="secondary" size="lg" onClick={onClose}>
            {language === "hi" ? "रद्द करें" : language === "mr" ? "रद्द करा" : "Cancel"}
          </Button>
          <Button type="submit" variant="primary" size="lg">
            {language === "hi" ? "बदलाव सहेजें" : language === "mr" ? "बदल जतन करा" : "Save Override"}
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
