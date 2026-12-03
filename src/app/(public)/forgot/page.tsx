import { Suspense } from "react";
import { ForgotForm } from "@/components/reset-forms";

export const metadata = { robots: { index: false, follow: false } };

export default function ForgotPage() {
  return <div className="px-4 py-16"><Suspense><ForgotForm /></Suspense></div>;
}
