"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CircleAlert } from "lucide-react";

export default function AdminError({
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
      <h1>Грешка в админ панела</h1>
      <p>Не успяхме да заредим тази страница. Опитайте отново.</p>
      <div className="route-status-actions">
        <button type="button" className="primary-button route-status-button" onClick={reset}>
          Опитай отново
        </button>
        <Link className="back-link" href="/admin">
          ← Към админ панела
        </Link>
      </div>
    </main>
  );
}
