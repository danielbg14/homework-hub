"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CircleAlert } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="route-status">
      <div className="route-status-icon" aria-hidden="true">
        <CircleAlert size={24} />
      </div>
      <h1>Нещо се обърка</h1>
      <p>Възникна неочаквана грешка. Опитайте отново.</p>
      <div className="route-status-actions">
        <button type="button" className="primary-button route-status-button" onClick={reset}>
          Опитай отново
        </button>
        <Link className="back-link" href="/">
          ← Към началната страница
        </Link>
      </div>
    </main>
  );
}
