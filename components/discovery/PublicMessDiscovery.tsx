"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Compass,
  MapPin,
  ArrowRight,
  Sparkles,
  Search,
  ShieldCheck,
  Building2,
  UtensilsCrossed,
  Leaf,
  Utensils,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatPaise } from "@/lib/domain/currency";
import {
  getPublicDiscoveryMessesAction,
  PublicMessCardData,
} from "@/app/actions/customerActions";

interface PublicMessDiscoveryProps {
  title?: string;
  subtitle?: string;
  defaultExpanded?: boolean;
  initialMesses?: PublicMessCardData[];
}

export function PublicMessDiscovery({
  title = "Browse Open Messes Near You",
  subtitle = "Discover verified mess kitchens accepting new student memberships",
  defaultExpanded = true,
  initialMesses,
}: PublicMessDiscoveryProps) {
  const [messes, setMesses] = useState<PublicMessCardData[]>(initialMesses || []);
  const [loading, setLoading] = useState(!initialMesses || initialMesses.length === 0);
  const [searchQuery, setSearchQuery] = useState("");
  const [dietFilter, setDietFilter] = useState<"all" | "pure_veg" | "veg_nonveg">("all");
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  useEffect(() => {
    let isMounted = true;
    getPublicDiscoveryMessesAction().then((res) => {
      if (isMounted) {
        if (res.success && res.data) {
          setMesses(res.data);
        } else if (!initialMesses) {
          setMesses([]);
        }
        setLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredMesses = messes.filter((m) => {
    const matchesDiet =
      dietFilter === "all" ? true : m.dietType === dietFilter;
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !query ||
      m.name.toLowerCase().includes(query) ||
      m.areaLandmark.toLowerCase().includes(query);

    return matchesDiet && matchesQuery;
  });

  return (
    <div className="w-full space-y-4 pt-2">
      {/* Discovery Section Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-xl border border-[#E4E7EC] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF3] border border-[#A7F3D0] flex items-center justify-center text-[#0F5132] shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#101828] tracking-tight">{title}</h3>
              <Badge variant="emerald" size="sm" dot>
                {messes.length} Listed
              </Badge>
            </div>
            <p className="text-xs text-[#475467] mt-0.5">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {!isExpanded && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsExpanded(true)}
              leftIcon={<Compass className="w-4 h-4 text-[#0F5132]" />}
              className="text-xs font-bold border-[#A7F3D0] text-[#0F5132] hover:bg-[#ECFDF3]"
            >
              Browse Open Messes ({messes.length})
            </Button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          {messes.length > 0 && (
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
              <div className="flex-1">
                <Input
                  placeholder="Search by college, campus area, or landmark..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="w-4 h-4 text-[#667085]" />}
                />
              </div>

              {/* Diet Filter Pills */}
              <div className="flex items-center gap-1.5 self-start sm:self-auto bg-[#F2F4F7] p-1 rounded-lg border border-[#E4E7EC] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setDietFilter("all")}
                  className={`px-3 py-1.5 min-h-[44px] inline-flex items-center rounded-md transition-colors ${
                    dietFilter === "all"
                      ? "bg-white text-[#101828] shadow-xs"
                      : "text-[#667085] hover:text-[#101828]"
                  }`}
                >
                  All Food
                </button>
                <button
                  type="button"
                  onClick={() => setDietFilter("pure_veg")}
                  className={`px-3 py-1.5 min-h-[44px] inline-flex items-center gap-1.5 rounded-md transition-colors ${
                    dietFilter === "pure_veg"
                      ? "bg-white text-[#0F5132] shadow-xs"
                      : "text-[#667085] hover:text-[#0F5132]"
                  }`}
                >
                  <Leaf className="w-3.5 h-3.5 text-[#0F5132]" />
                  <span>Pure Veg</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDietFilter("veg_nonveg")}
                  className={`px-3 py-1.5 min-h-[44px] inline-flex items-center gap-1.5 rounded-md transition-colors ${
                    dietFilter === "veg_nonveg"
                      ? "bg-white text-[#101828] shadow-xs"
                      : "text-[#667085] hover:text-[#101828]"
                  }`}
                >
                  <Utensils className="w-3.5 h-3.5 text-[#B45309]" />
                  <span>Veg &amp; Non-Veg</span>
                </button>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="p-5 rounded-xl border border-[#E4E7EC] bg-white animate-pulse space-y-3"
                >
                  <div className="h-4 bg-[#F2F4F7] rounded w-2/3" />
                  <div className="h-3 bg-[#F2F4F7] rounded w-1/2" />
                  <div className="h-8 bg-[#F2F4F7] rounded w-full mt-4" />
                </div>
              ))}
            </div>
          ) : filteredMesses.length === 0 ? (
            /* Clean Empty State */
            <Card className="p-8 text-center bg-white border-[#E4E7EC] space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#F2F4F7] text-[#667085] flex items-center justify-center mx-auto">
                <Building2 className="w-6 h-6 text-[#98A2B3]" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#101828]">
                  {messes.length === 0
                    ? "No public messes listed yet."
                    : "No messes match your search criteria."}
                </p>
                <p className="text-xs text-[#667085] max-w-md mx-auto">
                  {messes.length === 0
                    ? "Ask your mess owner for their 6-character join code to enter directly."
                    : "Try searching for a different landmark or clearing the diet filter."}
                </p>
              </div>
            </Card>
          ) : (
            /* Discovery Cards Grid (1 col on 360px mobile, 2-3 cols on 1280px desktop) */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMesses.map((mess) => {
                const isVeg = mess.dietType === "pure_veg";
                return (
                  <Card
                    key={mess.id}
                    elevated
                    className="p-5 flex flex-col justify-between border-[#E4E7EC] hover:border-[#A7F3D0] hover:shadow-md transition-all group bg-white"
                  >
                    <div className="space-y-3">
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={isVeg ? "emerald" : "amber"}
                          size="sm"
                          className="font-medium text-[11px] inline-flex items-center gap-1"
                        >
                          {isVeg ? (
                            <>
                              <Leaf className="w-3 h-3 text-[#0F5132]" />
                              <span>Pure Veg</span>
                            </>
                          ) : (
                            <>
                              <Utensils className="w-3 h-3 text-[#B45309]" />
                              <span>Veg &amp; Non-Veg</span>
                            </>
                          )}
                        </Badge>
                        <span className="text-xs font-black font-numeric text-[#0F5132]">
                          From {formatPaise(mess.startingPricePaise)}/thali
                        </span>
                      </div>

                      {/* Mess Name */}
                      <div>
                        <h4 className="text-base font-bold text-[#101828] group-hover:text-[#0F5132] transition-colors leading-snug">
                          {mess.name}
                        </h4>
                        {/* Area / Landmark */}
                        <p className="text-xs text-[#475467] flex items-start gap-1.5 mt-1 leading-relaxed">
                          <MapPin className="w-3.5 h-3.5 text-[#0F5132] shrink-0 mt-0.5" />
                          <span>{mess.areaLandmark}</span>
                        </p>
                      </div>

                      {/* Privacy Seal Notice */}
                      <div className="pt-2 border-t border-[#F2F4F7] flex items-center gap-1.5 text-[11px] text-[#667085]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0F5132] shrink-0" />
                        <span>Contact info &amp; menu unlocked upon owner approval</span>
                      </div>
                    </div>

                    {/* Action CTA Button */}
                    <div className="pt-4 mt-2">
                      <Link href={`/join/${mess.slug}`}>
                        <Button
                          variant="primary"
                          size="md"
                          className="w-full text-xs font-bold flex items-center justify-center gap-1.5"
                          rightIcon={<ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />}
                        >
                          Request to Join
                        </Button>
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
