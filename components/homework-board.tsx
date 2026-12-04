"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  Search,
  Sparkles,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  Check,
} from "lucide-react";

import { getSubjectIcon } from "@/lib/subject-icons";
import type { Homework } from "@/lib/types";

type Filter = "all" | "today" | "upcoming" | "overdue";

function statusOf(date: string) {
  const now = new Date();
  const due = new Date(date);
  const hours = (due.getTime() - now.getTime()) / 36e5;

  if (hours < 0) return "overdue" as const;
  if (hours <= 24) return "soon" as const;

  return "active" as const;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("bg-BG", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function remaining(value: string) {
  const ms = new Date(value).getTime() - Date.now();

  if (ms < 0) return "Срокът е изтекъл";

  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);

  if (days) return `Остават ${days} ${days === 1 ? "ден" : "дни"}`;
  if (hours) return `Остават ${hours} ч.`;

  return "По-малко от час";
}

export function HomeworkBoard() {
  const [items, setItems] = useState<Homework[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [subject, setSubject] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [subjectOpen, setSubjectOpen] = useState(false);
  const [clock, setClock] = useState(0);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/homeworks")
      .then((response) => {
        if (!response.ok) throw new Error("Неуспешно зареждане");
        return response.json();
      })
      .then((data) => {
        if (cancelled) return;
        if (!Array.isArray(data)) throw new Error("Невалидни данни");
        setItems(data);
        setLoadError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setClock((value) => value + 1);
    }, 60_000);

    return () => window.clearInterval(interval);
  }, []);

  const subjects = useMemo(
    () =>
      Array.from(
        new Map(items.map((item) => [item.subject.id, item.subject])).values()
      ),
    [items]
  );

  const selectedSubject = subjects.find((item) => item.id === subject);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setSubjectOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSubjectOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const counts = useMemo(() => {
    const now = new Date(clock);

    return {
      all: items.length,
      today: items.filter(
        (item) =>
          new Date(item.dueAt).toDateString() === now.toDateString() &&
          statusOf(item.dueAt) !== "overdue"
      ).length,
      upcoming: items.filter((item) => statusOf(item.dueAt) !== "overdue")
        .length,
      overdue: items.filter((item) => statusOf(item.dueAt) === "overdue")
        .length,
    };
  }, [items, clock]);

  const filtered = items.filter((item) => {
    const status = statusOf(item.dueAt);

    const matchesFilter =
      filter === "all" ||
      (filter === "today" &&
        new Date(item.dueAt).toDateString() === new Date().toDateString() &&
        status !== "overdue") ||
      (filter === "upcoming" && status !== "overdue") ||
      (filter === "overdue" && status === "overdue");

    const matchesSubject = subject === "all" || item.subject.id === subject;

    const text =
      `${item.title} ${item.content} ${item.subject.name}`.toLowerCase();

    return (
      matchesFilter && matchesSubject && text.includes(query.toLowerCase())
    );
  });

  return (
    <div className="board-wrap">
      <section className="welcome-card">
        <div className="welcome-copy">
          <span className="eyebrow">
            <Sparkles size={14} /> ТВОЕТО МЯСТО ЗА УЧЕНЕ
          </span>

          <h1>
            Малките стъпки
            <br />
            <em>водят до големи успехи.</em>
          </h1>

          <p>Всичките ти домашни работи — подредени на едно място.</p>
        </div>

        <div className="welcome-art" aria-hidden="true">
          <div className="sun-shape" />
          <div className="paper-shape">
            <span>днес</span>
            <strong>
              учи с
              <br />
              усмивка
            </strong>
            <small>✳</small>
          </div>
          <span className="scribble">✳</span>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <span className="eyebrow">ТВОЯТ УЧЕБЕН ПЛАН</span>
          <h2>
            Домашни работи<span className="hand-dot">.</span>
          </h2>
        </div>

        <div className="total-pill">
          <BookOpen size={15} />
          {items.length} {items.length === 1 ? "задача" : "задачи"}
        </div>
      </div>

      <div className="filter-row">
        <div className="tabs">
          {(
            [
              { id: "all", label: "Всички" },
              { id: "today", label: "За днес" },
              { id: "upcoming", label: "Предстоящи" },
              { id: "overdue", label: "Просрочени" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`tab ${filter === tab.id ? "selected" : ""}`}
            >
              {tab.label}
              <span>{counts[tab.id]}</span>
            </button>
          ))}
        </div>

        <div className="tools">
          <label className="search-box">
            <Search size={16} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Потърси домашна..."
            />
          </label>

          {/* Custom Subject Dropdown */}
          <div className="subject-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className={`subject-dropdown-trigger ${
                subjectOpen ? "open" : ""
              }`}
              onClick={() => setSubjectOpen((previous) => !previous)}
              aria-haspopup="listbox"
              aria-expanded={subjectOpen}
              aria-label="Филтриране по предмет"
            >
              <span className="subject-dropdown-selected">
                {selectedSubject ? (
                  <>
                    {(() => {
                      const Icon = getSubjectIcon(selectedSubject.name);

                      return (
                        <Icon
                          size={16}
                          className="subject-dropdown-icon"
                        />
                      );
                    })()}
                    {selectedSubject.name}
                  </>
                ) : (
                  "Всички предмети"
                )}
              </span>

              <motion.span
                animate={{ rotate: subjectOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="subject-dropdown-arrow"
              >
                <ChevronDown size={16} />
              </motion.span>
            </button>

            <AnimatePresence>
              {subjectOpen && (
                <motion.div
                  className="subject-dropdown-menu"
                  role="listbox"
                  aria-label="Избери предмет"
                  initial={{ opacity: 0, y: -8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.97 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={subject === "all"}
                    className={`subject-dropdown-option ${
                      subject === "all" ? "selected" : ""
                    }`}
                    onClick={() => {
                      setSubject("all");
                      setSubjectOpen(false);
                    }}
                  >
                    <span className="subject-option-icon all-subjects">
                      <BookOpen size={15} />
                    </span>

                    <span>Всички предмети</span>

                    {subject === "all" && (
                      <Check size={16} className="option-check" />
                    )}
                  </button>

                  <div className="subject-dropdown-divider" />

                  {subjects.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={subject === item.id}
                      className={`subject-dropdown-option ${
                        subject === item.id ? "selected" : ""
                      }`}
                      onClick={() => {
                        setSubject(item.id);
                        setSubjectOpen(false);
                      }}
                    >
                      {(() => {
                        const Icon = getSubjectIcon(item.name);

                        return (
                          <Icon
                            size={16}
                            className="subject-dropdown-icon"
                          />
                        );
                      })()}

                      <span>{item.name}</span>

                      {subject === item.id && (
                        <Check size={16} className="option-check" />
                      )}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="loader" />
          <p>Подреждаме домашните...</p>
        </div>
      ) : loadError ? (
        <div className="empty-state">
          <div className="empty-icon">
            <AlertCircle size={25} />
          </div>

          <h3>Не успяхме да заредим домашните</h3>

          <p>Провери връзката и опресни страницата.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <CalendarDays size={25} />
          </div>

          <h3>
            {items.length
              ? "Няма намерени домашни"
              : "Засега всичко е спокойно"}
          </h3>

          <p>
            {items.length
              ? "Опитай с друг филтър или дума за търсене."
              : "Когато учителят добави домашна работа, тя ще се появи тук."}
          </p>
        </div>
      ) : (
        <motion.div layout className="homework-grid">
          <AnimatePresence mode="popLayout">
            {filtered.map((item, index) => {
              const status = statusOf(item.dueAt);

              return (
                <motion.article
                  layout
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{
                    duration: 0.34,
                    delay: Math.min(index, 7) * 0.05,
                    ease: [0.2, 0.7, 0.2, 1],
                  }}
                  className={`homework-card ${status}`}
                >
                  <div className="card-top">
                    <span className="subject-tag">
                      {(() => {
                        const Icon = getSubjectIcon(item.subject.name);

                        return <Icon size={14} className="subject-tag-icon" />;
                      })()}
                      {item.subject.name}
                    </span>

                    <span className={`status-tag ${status}`}>
                      {status === "overdue" ? (
                        <>
                          <AlertCircle size={13} /> Просрочена
                        </>
                      ) : status === "soon" ? (
                        <>
                          <Clock3 size={13} /> Наближава
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={13} /> Предстояща
                        </>
                      )}
                    </span>
                  </div>

                  <h3>{item.title}</h3>

                  <p className="homework-content">{item.content}</p>

                  <div className="card-footer">
                    <div className="deadline">
                      <CalendarDays size={15} />
                      <span>{formatDate(item.dueAt)}</span>
                    </div>

                    <span className={`remaining ${status}`}>
                      {remaining(item.dueAt)}
                    </span>
                  </div>

                  <div className="card-accent" />
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      <footer className="board-footer">
        <span>Създадено с грижа за ученето</span>
        <span>✳</span>
        <span>{process.env.NEXT_PUBLIC_SCHOOL_NAME || "Училищен дневник"}</span>
      </footer>
    </div>
  );
}