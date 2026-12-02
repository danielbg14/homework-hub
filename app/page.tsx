import { HomeworkBoard } from "@/components/homework-board";
import Link from "next/link";
export default function Home() {
  return (
    <main className="site-shell">
      <header className="site-header">
        <Link className="brand" href="/">
          <span className="brand-mark">✳</span>
          <span>
            Тетрадка<span className="brand-period">.</span>
          </span>
        </Link>
        <div className="header-right">
          <span className="class-label">
            {process.env.NEXT_PUBLIC_CLASS_NAME || "Моят клас"}
          </span>
          <Link className="admin-link" href="/admin">
            Администратор <span>↗</span>
          </Link>
        </div>
      </header>
      <HomeworkBoard />
    </main>
  );
}