import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <main className="route-status">
      <div className="route-status-icon" aria-hidden="true">
        <FileQuestion size={24} />
      </div>
      <h1>Страницата не е намерена</h1>
      <p>Тази връзка не води към съществуваща страница.</p>
      <div className="route-status-actions">
        <Link className="primary-button route-status-button" href="/">
          Към началната страница
        </Link>
      </div>
    </main>
  );
}
