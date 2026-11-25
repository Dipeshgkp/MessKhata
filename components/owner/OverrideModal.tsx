"use client";

import React, { useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { KitchenMealRecord } from "@/lib/domain/kitchen";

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
  const [newStatus, setNewStatus] = useState<"expected" | "eaten" | "skipped" | "no_show">(
    meal?.status || "expected"
  );
  const [overrideNote, setOverrideNote] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideNote.trim()) {
      setError("Please enter a mandatory override reason for audit records.");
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
      title="Post-Cutoff Owner Override"
      description={`Adjust meal status for ${meal?.name} after cutoff lock.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div className="p-3 bg-[#FEF3C7] border border-[#FDE68A] rounded-xl text-xs text-[#78350F] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
          <span>
            Cutoff time has passed. Any adjustment to plate status requires an audit reason stored in the database.
          </span>
        </div>

        <Select
          label="Change Status To"
          value={newStatus}
          onChange={(e) => setNewStatus(e.target.value as any)}
          options={[
            { value: "expected", label: "Expected (Prepare plate)" },
            { value: "eaten", label: "Mark Eaten (Delivered)" },
            { value: "skipped", label: "Mark Skipped (₹0 charged)" },
            { value: "no_show", label: "No-Show (Prepared but did not eat)" },
          ]}
        />

        <Input
          label="Mandatory Reason Note"
          placeholder="e.g. Student called on phone, arriving 15m late"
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
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="lg">
            Save Override
          </Button>
        </div>
      </form>
    </BottomSheet>
  );
}
