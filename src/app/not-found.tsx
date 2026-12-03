import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-5xl font-semibold">404</p>
      <Link href="/" className="mt-6 inline-flex rounded-full bg-brand px-4 py-2 text-sm text-on-brand">Home</Link>
    </div>
  );
}
