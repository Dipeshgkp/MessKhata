import { Suspense } from "react";
import JoinMessPage from "./[slug]/page";

export default function JoinDefaultPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#667085]">Loading mess details...</div>}>
      <JoinMessPage />
    </Suspense>
  );
}
