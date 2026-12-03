export const metadata = { robots: { index: false, follow: false } };

export default function OfflinePage() {
  return (
    <div className="mx-auto grid min-h-[50vh] max-w-lg place-items-center px-4 py-16 text-center">
      <div>
        <h1 className="text-2xl font-semibold">KhojSewa</h1>
        <p className="mt-2 text-sm text-muted">You are offline. Open pages you already visited, or reconnect and try again.</p>
      </div>
    </div>
  );
}
