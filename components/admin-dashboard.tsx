
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  Plus,
  Trash2,
  CalendarDays,
  BookOpen,
  CircleAlert,
  CircleCheck,
  LogOut,
  Clock3,
  Pencil,
  X,
  ChevronDown,
  Check,
  Calculator,
  Languages,
  FlaskConical,
  Globe,
  Landmark,
  Atom,
  Music,
  Palette,
  Dumbbell,
  Monitor,
  Leaf,
  Microscope,
} from "lucide-react";

import Link from "next/link";

import type { LucideIcon } from "lucide-react";

type Subject = {
  id: string;
  name: string;
  color: string;
};

type Homework = {
  id: string;
  title: string;
  content: string;
  dueAt: string;
  subject: Subject;
};

type Notice = {
  id: number;
  type: "error" | "success";
  message: string;
};

function getErrorMessage(data: unknown, fallback: string) {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string" &&
    data.error.trim()
  ) {
    return data.error;
  }

  return fallback;
}

function formatSofiaLocal(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function getSubjectIcon(subjectName: string): LucideIcon {
  const name = subjectName.toLowerCase();

  if (name.includes("математ")) return Calculator;

  if (
    name.includes("българ") ||
    name.includes("литератур") ||
    name.includes("език") ||
    name.includes("англий") ||
    name.includes("немски") ||
    name.includes("френски")
  ) return Languages;

  if (name.includes("истор")) return Landmark;
  if (name.includes("географ")) return Globe;
  if (name.includes("биолог")) return Leaf;
  if (name.includes("хими")) return FlaskConical;
  if (name.includes("физик")) return Atom;

  if (
    name.includes("информ") ||
    name.includes("компют") ||
    name.includes("програми")
  ) return Monitor;

  if (name.includes("музик")) return Music;

  if (
    name.includes("изобраз") ||
    name.includes("рисув")
  ) return Palette;

  if (
    name.includes("спорт") ||
    name.includes("физичес")
  ) return Dumbbell;

  if (name.includes("природ")) return Microscope;

  return BookOpen;
}

export function AdminDashboard() {
  const [items, setItems] = useState<Homework[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [newSubjectOpen, setNewSubjectOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingSubjectName, setEditingSubjectName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);

  const [subjectOpen, setSubjectOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeId = useRef(0);

  const router = useRouter();

  const notify = useCallback((type: Notice["type"], message: string) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice({ id: ++noticeId.current, type, message });
    noticeTimer.current = setTimeout(() => setNotice(null), 4800);
  }, []);

  useEffect(
    () => () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    },
    []
  );

  const selectedSubject = subjects.find(
    (subject) => subject.id === subjectId
  );

  const load = useCallback(async () => {
    try {
      const [homeworksResponse, subjectsResponse] = await Promise.all([
        fetch("/api/homeworks"),
        fetch("/api/subjects"),
      ]);

      if (!homeworksResponse.ok || !subjectsResponse.ok) {
        notify("error", "Не успяхме да заредим домашните и предметите. Опитайте отново.");
        return false;
      }

      const [homeworksData, subjectsData] = await Promise.all([
        homeworksResponse.json(),
        subjectsResponse.json(),
      ]);

      if (!Array.isArray(homeworksData) || !Array.isArray(subjectsData)) {
        notify("error", "Получихме неочаквани данни от сървъра.");
        return false;
      }

      setItems(homeworksData);
      setSubjects(subjectsData);

      if (subjectsData[0]) {
        setSubjectId((current) => current || subjectsData[0].id);
      }

      return true;
    } catch {
      notify("error", "Няма връзка със сървъра. Проверете интернет връзката и опитайте отново.");
      return false;
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  // Затваряне при клик извън менюто или Escape
  useEffect(() => {
    if (!subjectOpen) return;

    function handleOutsideClick(event: MouseEvent) {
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

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [subjectOpen]);

  async function addSubject() {
    if (!newSubject.trim()) return;

    try {
      const response = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newSubject }),
      });
      const data: unknown = await response.json();

      if (!response.ok) {
        notify("error", getErrorMessage(data, "Не успяхме да добавим предмета."));
        return;
      }

      setNewSubject("");
      setNewSubjectOpen(false);
      if (await load()) {
        if (typeof data === "object" && data !== null && "id" in data && typeof data.id === "string") {
          setSubjectId(data.id);
        }
        notify("success", "Предметът е добавен успешно.");
      }
    } catch {
      notify("error", "Възникна проблем при добавянето на предмета. Опитайте отново.");
    }
  }

  async function updateSubject(subject: Subject) {
    const name = editingSubjectName.trim();
    if (!name) {
      notify("error", "Името на предмета не може да бъде празно.");
      return;
    }
    if (name === subject.name) {
      setEditingSubjectId(null);
      return;
    }

    try {
      const response = await fetch(`/api/subjects/${subject.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        notify("error", getErrorMessage(data, "Не успяхме да запазим промените по предмета."));
        return;
      }
      setEditingSubjectId(null);
      setEditingSubjectName("");
      if (await load()) notify("success", "Промените по предмета са запазени.");
    } catch {
      notify("error", "Възникна проблем при редактирането на предмета. Опитайте отново.");
    }
  }

  async function removeSubject(subject: Subject) {
    if (!confirm(`Сигурни ли сте, че искате да изтриете "${subject.name}"?`)) return;

    try {
      const response = await fetch(`/api/subjects/${subject.id}`, { method: "DELETE" });
      const data: unknown = await response.json();
      if (!response.ok) {
        notify("error", getErrorMessage(data, "Не успяхме да изтрием предмета."));
        return;
      }
      if (await load()) notify("success", "Предметът е изтрит.");
    } catch {
      notify("error", "Възникна проблем при изтриването на предмета. Опитайте отново.");
    }
  }

  async function addHomework(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const wasEditing = Boolean(editingId);
    setBusy(true);

    try {
      const response = await fetch(
        editingId ? `/api/homeworks/${editingId}` : "/api/homeworks",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            content,
            subjectId,
            dueAt,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        notify("error", getErrorMessage(data, "Не успяхме да запазим домашната работа."));
        return;
      }

      resetForm();
      if (await load()) {
        notify("success", wasEditing ? "Промените по домашната са запазени." : "Домашната работа е публикувана.");
      }
    } catch {
      notify("error", "Възникна проблем при записването. Проверете връзката и опитайте отново.");
    } finally {
      setBusy(false);
    }
  }

  function resetForm() {
    setTitle("");
    setContent("");
    setDueAt("");
    setEditingId(null);
  }

  function editHomework(item: Homework) {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setSubjectId(item.subject.id);

    setDueAt(formatSofiaLocal(item.dueAt));
    setSubjectOpen(false);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(id: string) {
    if (
      !confirm(
        "Сигурни ли сте, че искате да изтриете тази домашна работа?"
      )
    ) return;

    try {
      const response = await fetch(`/api/homeworks/${id}`, { method: "DELETE" });
      const data: unknown = await response.json();
      if (!response.ok) {
        notify("error", getErrorMessage(data, "Не успяхме да изтрием домашната работа."));
        return;
      }
      if (await load()) notify("success", "Домашната работа е изтрита.");
    } catch {
      notify("error", "Възникна проблем при изтриването. Проверете връзката и опитайте отново.");
    }
  }

  async function logout() {
    try {
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } catch {
      notify("error", "Не успяхме да излезем от профила. Опитайте отново.");
    }
  }

  return (
    <div className="admin-shell">
      {notice &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            key={notice.id}
            className={`admin-toast ${notice.type}`}
            role={notice.type === "error" ? "alert" : "status"}
            aria-live={notice.type === "error" ? "assertive" : "polite"}
          >
            <span className="admin-toast-icon" aria-hidden="true">
              {notice.type === "error" ? <CircleAlert size={20} /> : <CircleCheck size={20} />}
            </span>
            <span className="admin-toast-message">{notice.message}</span>
            <button
              type="button"
              className="admin-toast-close"
              aria-label="Затвори известието"
              onClick={() => {
                if (noticeTimer.current) clearTimeout(noticeTimer.current);
                setNotice(null);
              }}
            >
              <X size={16} />
            </button>
            <span className="admin-toast-progress" aria-hidden="true" />
          </div>,
          document.body
        )}
      <header className="admin-top">
        <Link href="/" className="brand">
          <span className="brand-mark">✳</span>
          <span>
            Тетрадка<span className="brand-period">.</span>
          </span>
        </Link>

        <div className="admin-actions">
          <span className="admin-label">АДМИНИСТРАТОР</span>
          <button className="logout-button" onClick={logout}>
            <LogOut size={15} />
            Изход
          </button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-intro">
          <div>
            <span className="eyebrow">УПРАВЛЕНИЕ</span>
            <h1>
              Административен
              <br />
              <em>панел.</em>
            </h1>
            <p>Добавяйте и управлявайте домашните на класа.</p>
          </div>

          <div className="admin-stat">
            <BookOpen size={20} />
            <strong>{items.length}</strong>
            <span>публикувани задачи</span>
          </div>
        </div>

        <div className="admin-columns">
          <section className="admin-form-card">
            <div className="form-heading">
              <span className="form-icon">
                <Plus size={18} />
              </span>
              <div>
                <h2>
                  {editingId
                    ? "Редактиране на домашна"
                    : "Нова домашна"}
                </h2>
                <p>
                  {editingId
                    ? "Променете данните и запазете."
                    : "Попълнете информацията за задачата."}
                </p>
              </div>
            </div>

            <form onSubmit={addHomework} className="homework-form">
              <label className="field-label">
                Заглавие
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Например: Упражнения от урок 5"
                />
              </label>

              <label className="field-label">
                Предмет

                <div className="inline-subject">
                  <div className="subject-select" ref={dropdownRef}>
                    <button
                      type="button"
                      className={`subject-select-trigger ${
                        subjectOpen ? "is-open" : ""
                      }`}
                      onClick={() => setSubjectOpen((open) => !open)}
                      aria-haspopup="listbox"
                      aria-expanded={subjectOpen}
                    >
                      {selectedSubject ? (
                        <>
                          {(() => {
                            const Icon = getSubjectIcon(
                              selectedSubject.name
                            );

                            return (
                              <Icon
                                size={17}
                                className="subject-select-icon"
                                style={{
                                  color: selectedSubject.color,
                                }}
                              />
                            );
                          })()}

                          <span className="subject-select-name">
                            {selectedSubject.name}
                          </span>
                        </>
                      ) : (
                        <span className="subject-select-placeholder">
                          Изберете предмет
                        </span>
                      )}

                      <ChevronDown
                        size={17}
                        className="subject-select-chevron"
                      />
                    </button>

                    {subjectOpen && (
                      <div
                        className="subject-select-menu"
                        role="listbox"
                        aria-label="Изберете предмет"
                      >
                        {subjects.length === 0 ? (
                          <div className="subject-select-empty">
                            Няма добавени предмети.
                          </div>
                        ) : (
                          subjects.map((subject) => {
                            const Icon = getSubjectIcon(subject.name);
                            const isSelected =
                              subject.id === subjectId;

                            return (
                              <button
                                key={subject.id}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                className={`subject-select-option ${
                                  isSelected ? "selected" : ""
                                }`}
                                onClick={() => {
                                  setSubjectId(subject.id);
                                  setSubjectOpen(false);
                                }}
                              >
                                <Icon
                                  size={17}
                                  className="subject-select-icon"
                                  style={{ color: subject.color }}
                                />

                                <span>{subject.name}</span>

                                {isSelected && (
                                  <Check
                                    size={16}
                                    className="subject-select-check"
                                  />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="add-subject"
                    title="Добави предмет"
                    onClick={() => setNewSubjectOpen(true)}
                  >
                    +
                  </button>
                </div>
              </label>

              {newSubjectOpen && (
                <div className="new-subject-confirm">
                  <input
                    aria-label="Име на нов предмет"
                    value={newSubject}
                    onChange={(event) => setNewSubject(event.target.value)}
                    placeholder="Име на предмет"
                  />
                  <button type="button" onClick={addSubject} disabled={!newSubject.trim()}>
                    Добави
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewSubject("");
                      setNewSubjectOpen(false);
                    }}
                  >
                    Отказ
                  </button>
                </div>
              )}

              <label className="field-label">
                Описание на домашната работа
                <textarea
                  required
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Опишете задачите, страниците или упражненията..."
                />
              </label>

              <label className="field-label">
                Краен срок
                <div className="input-wrap">
                  <CalendarDays size={17} />
                  <input
                    required
                    type="datetime-local"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                    min={formatSofiaLocal(new Date())}
                  />
                </div>
              </label>

              <button
                className="primary-button"
                disabled={busy || !subjects.length}
              >
                {busy
                  ? "Запазване..."
                  : (
                    <>
                      {editingId
                        ? "Запази промените"
                        : "Публикувай домашната"}
                      <Plus size={17} />
                    </>
                  )}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-edit"
                  onClick={resetForm}
                >
                  <X size={15} />
                  Откажи редакцията
                </button>
              )}

              {!subjects.length && (
                <p className="form-hint">
                  Първо добавете поне един предмет.
                </p>
              )}
            </form>
          </section>

          <section className="admin-list-card">
            <div className="form-heading">
              <span className="form-icon">
                <CalendarDays size={18} />
              </span>
              <div>
                <h2>Публикувани домашни</h2>
                <p>Последните добавени задачи.</p>
              </div>
            </div>

            <div className="admin-homework-list">
              {items.length === 0 ? (
                <div className="admin-empty">
                  Все още няма публикувани домашни.
                </div>
              ) : (
                items.map((item) => {
                  const Icon = getSubjectIcon(item.subject.name);

                  return (
                    <article
                      className="admin-homework"
                      key={item.id}
                    >
                      <div className="admin-homework-main">
                        <span
                          className="subject-tag"
                          style={
                            {
                              "--subject-color": item.subject.color,
                            } as CSSProperties
                          }
                        >
                          <Icon
                            size={14}
                            style={{ color: item.subject.color }}
                          />
                          {item.subject.name}
                        </span>

                        <h3>{item.title}</h3>
                        <p>{item.content}</p>

                        <small>
                          <Clock3 size={13} />
                          {new Intl.DateTimeFormat("bg-BG", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          }).format(new Date(item.dueAt))}
                        </small>
                      </div>

                      <div className="admin-item-actions">
                        <button
                          className="edit-button"
                          title="Редактирай"
                          onClick={() => editHomework(item)}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          className="delete-button"
                          title="Изтрий"
                          onClick={() => remove(item.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {subjects.length > 0 && (
              <div className="admin-subject-section">
                <h3>Предмети</h3>
                <div className="admin-subject-manager" aria-label="Предмети за управление">
                  {subjects.map((subject) => (
                    <div className="admin-subject-row" key={subject.id}>
                      {editingSubjectId === subject.id ? (
                        <form
                          className="subject-edit-form"
                          onSubmit={(event) => {
                            event.preventDefault();
                            void updateSubject(subject);
                          }}
                        >
                          <div className="subject-edit-fields">
                            <input
                              aria-label={`Ново име за ${subject.name}`}
                              value={editingSubjectName}
                              onChange={(event) => setEditingSubjectName(event.target.value)}
                              maxLength={80}
                              required
                              autoFocus
                            />
                          </div>
                          <div className="subject-edit-actions">
                            <button type="submit" className="subject-save-button">
                              <Check size={14} />
                              Запази
                            </button>
                            <button
                              type="button"
                              className="subject-cancel-button"
                              onClick={() => {
                                setEditingSubjectId(null);
                                setEditingSubjectName("");
                              }}
                            >
                              <X size={14} />
                              Отказ
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="subject-display">
                          <span
                            className="subject-color-preview"
                            style={{ backgroundColor: subject.color }}
                            aria-hidden="true"
                          />
                          <span>{subject.name}</span>
                          <button
                            type="button"
                            title={`Редактирай ${subject.name}`}
                            onClick={() => {
                              setEditingSubjectId(subject.id);
                              setEditingSubjectName(subject.name);
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            title={`Изтрий ${subject.name}`}
                            onClick={() => void removeSubject(subject)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}