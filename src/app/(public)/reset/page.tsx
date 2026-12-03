import { Suspense } from "react";
import { ResetForm } from "@/components/reset-forms";

export const metadata = { robots: { index: false, follow: false } };

export default function ResetPage() {
  return <div className="px-4 py-16"><Suspense><ResetForm /></Suspense></div>;
}
