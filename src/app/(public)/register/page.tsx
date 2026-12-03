import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata = { robots: { index: false, follow: false } };

export default function RegisterPage() {
  return <div className="px-4 py-16"><Suspense><AuthForm mode="register" /></Suspense></div>;
}
