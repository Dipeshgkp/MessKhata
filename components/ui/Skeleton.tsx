import React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-[#EAECF0] dark:bg-[#D0D5DD]/40",
        className
      )}
      {...props}
    />
  );
}

/** Pre-composed Skeleton card matching exact meal card height */
export function MealCardSkeleton() {
  return (
    <div className="card-surface p-5 space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-32 rounded-lg" />
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-full rounded" />
        <Skeleton className="h-4 w-3/4 rounded" />
      </div>
      <div className="pt-2 border-t border-[#F2F4F7] flex items-center justify-between">
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>
    </div>
  );
}

/** Pre-composed Skeleton for stats cards */
export function StatCardSkeleton() {
  return (
    <div className="card-surface p-4 space-y-2.5">
      <Skeleton className="h-4 w-20 rounded" />
      <Skeleton className="h-8 w-28 rounded" />
      <Skeleton className="h-3 w-36 rounded" />
    </div>
  );
}
