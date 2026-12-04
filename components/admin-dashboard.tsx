
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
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
  Archive,
  ArchiveRestore,
  KeyRound,
  LockKeyhole,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import Link from "next/link";
import { DeadlinePicker } from "@/components/deadline-picker";
import {
  clearBgValidity,
  setBgValidity,
  syncBgPasswordValidity,
} from "@/lib/form-validation";
import { getSubjectIcon } from "@/lib/subject-icons";
import type { Homework, Subject } from "@/lib/types";

type Notice = {
  id: number;
  type: "error" | "success";
  message: string;
};

type ListTab = "active" | "archived";

const ADMIN_PAGE_SIZE = 10;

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
  const [listTab, setListTab] = useState<ListTab>("active");
  const [listPage, setListPage] = useState(1);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);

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

  const activeItems = items.filter((item) => !item.archivedAt);
  const archivedItems = items.filter((item) => Boolean(item.archivedAt));
  const visibleItems = listTab === "active" ? activeItems : archivedItems;
  const totalPages = Math.max(1, Math.ceil(visibleItems.length / ADMIN_PAGE_SIZE));
  const currentPage = Math.min(listPage, totalPages);
  const pagedItems = visibleItems.slice(
    (currentPage - 1) * ADMIN_PAGE_SIZE,
    currentPage * ADMIN_PAGE_SIZE
  );

  const load = useCallback(async () => {
    try {
      const [homeworksResponse, subjectsResponse] = await Promise.all([
        fetch("/api/homeworks?scope=admin"),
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

  async function setArchived(id: string, archived: boolean) {
    try {
      const response = await fetch(`/api/homeworks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archived }),
      });
      const data: unknown = await response.json();

      if (!response.ok) {
        notify(
          "error",
          getErrorMessage(
            data,
            archived
              ? "Не успяхме да архивираме домашната."
              : "Не успяхме да възстановим домашната."
          )
        );
        return;
      }

      if (await load()) {
        notify(
          "success",
          archived
            ? "Домашната е архивирана."
            : "Домашната е възстановена."
        );
      }
    } catch {
      notify("error", "Възникна проблем при обновяването. Опитайте отново.");
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      notify("error", "Новата парола и потвърждението не съвпадат.");
      return;
    }

    if (newPassword.length < 12) {
      notify("error", "Новата парола трябва да е поне 12 символа.");
      return;
    }

    setPasswordBusy(true);

    try {
      const response = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data: unknown = await response.json();

      if (!response.ok) {
        notify(
          "error",
          getErrorMessage(
            data,
            "Не успяхме да сменим паролата. Проверете текущата парола."
          )
        );
        return;
      }

      const auditLogged =
        typeof data === "object" &&
        data !== null &&
        "auditLogged" in data &&
        data.auditLogged === false
          ? false
          : true;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordOpen(false);
      notify(
        auditLogged ? "success" : "error",
        auditLogged
          ? "Паролата е сменена успешно."
          : getErrorMessage(
              data,
              "Паролата е сменена, но записът в дневника не успя."
            )
      );
    } catch {
      notify("error", "Възникна проблем при смяната на паролата.");
    } finally {
      setPasswordBusy(false);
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
          <button
            type="button"
            className="password-toggle-button"
            onClick={() => setPasswordOpen((open) => !open)}
            aria-expanded={passwordOpen}
          >
            <KeyRound size={15} />
            Парола
          </button>
          <button className="logout-button" onClick={logout}>
            <LogOut size={15} />
            Изход
          </button>
        </div>
      </header>

      <AnimatePresence initial={false}>
        {passwordOpen && (
          <motion.div
            key="admin-password-panel"
            className="admin-password-panel"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <motion.form
              className="admin-password-form"
              onSubmit={changePassword}
              initial={{ y: -10 }}
              animate={{ y: 0 }}
              exit={{ y: -8 }}
              transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <label className="field-label">
                Текуща парола
                <div className="input-wrap">
                  <LockKeyhole size={17} />
                  <input
                    type="password"
                    required
                    minLength={12}
                    autoComplete="current-password"
                    placeholder="Текуща парола"
                    value={currentPassword}
                    onChange={(event) => {
                      setCurrentPassword(event.target.value);
                      syncBgPasswordValidity(event, {
                        valueMissing: "Моля, въведете текущата парола.",
                        tooShort: "Паролата трябва да е поне 12 символа.",
                      });
                    }}
                    onInvalid={(event) =>
                      setBgValidity(event, {
                        valueMissing: "Моля, въведете текущата парола.",
                        tooShort: "Паролата трябва да е поне 12 символа.",
                      })
                    }
                  />
                </div>
              </label>
              <label className="field-label">
                Нова парола
                <div className="input-wrap">
                  <LockKeyhole size={17} />
                  <input
                    type="password"
                    required
                    minLength={12}
                    autoComplete="new-password"
                    placeholder="Поне 12 символа"
                    value={newPassword}
                    onChange={(event) => {
                      setNewPassword(event.target.value);
                      syncBgPasswordValidity(event, {
                        valueMissing: "Моля, въведете нова парола.",
                        tooShort: "Паролата трябва да е поне 12 символа.",
                      });
                    }}
                    onInvalid={(event) =>
                      setBgValidity(event, {
                        valueMissing: "Моля, въведете нова парола.",
                        tooShort: "Паролата трябва да е поне 12 символа.",
                      })
                    }
                  />
                </div>
              </label>
              <label className="field-label">
                Потвърдете новата парола
                <div className="input-wrap">
                  <LockKeyhole size={17} />
                  <input
                    type="password"
                    required
                    minLength={12}
                    autoComplete="new-password"
                    placeholder="Повторете новата парола"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value);
                      syncBgPasswordValidity(event, {
                        valueMissing: "Моля, потвърдете новата парола.",
                        tooShort: "Паролата трябва да е поне 12 символа.",
                      });
                    }}
                    onInvalid={(event) =>
                      setBgValidity(event, {
                        valueMissing: "Моля, потвърдете новата парола.",
                        tooShort: "Паролата трябва да е поне 12 символа.",
                      })
                    }
                  />
                </div>
              </label>
              <button
                type="submit"
                className="primary-button"
                disabled={passwordBusy}
              >
                {passwordBusy ? "Запазване..." : "Смени паролата"}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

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
            <strong>{activeItems.length}</strong>
            <span>активни задачи</span>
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
                  onChange={(e) => {
                    clearBgValidity(e);
                    setTitle(e.target.value);
                  }}
                  onInvalid={(e) =>
                    setBgValidity(e, {
                      valueMissing: "Моля, въведете заглавие.",
                    })
                  }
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
                  onChange={(e) => {
                    clearBgValidity(e);
                    setContent(e.target.value);
                  }}
                  onInvalid={(e) =>
                    setBgValidity(e, {
                      valueMissing: "Моля, въведете описание на домашната.",
                    })
                  }
                  placeholder="Опишете задачите, страниците или упражненията..."
                />
              </label>

              <div className="field-label">
                Краен срок
                <DeadlinePicker
                  required
                  value={dueAt}
                  onChange={setDueAt}
                  {...(!editingId
                    ? { min: formatSofiaLocal(new Date()) }
                    : {})}
                />
              </div>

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
                <p>Управлявайте активните и архивираните задачи.</p>
              </div>
            </div>

            <div className="admin-list-tabs" role="tablist" aria-label="Списък с домашни">
              <button
                type="button"
                role="tab"
                aria-selected={listTab === "active"}
                className={`admin-list-tab ${listTab === "active" ? "selected" : ""}`}
                onClick={() => {
                  setListTab("active");
                  setListPage(1);
                }}
              >
                Активни
                <span>{activeItems.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listTab === "archived"}
                className={`admin-list-tab ${listTab === "archived" ? "selected" : ""}`}
                onClick={() => {
                  setListTab("archived");
                  setListPage(1);
                }}
              >
                Архив
                <span>{archivedItems.length}</span>
              </button>
            </div>

            <div className="admin-homework-list">
              {visibleItems.length === 0 ? (
                <div className="admin-empty">
                  {listTab === "active"
                    ? "Все още няма публикувани домашни."
                    : "Архивът е празен."}
                </div>
              ) : (
                pagedItems.map((item) => {
                  const Icon = getSubjectIcon(item.subject.name);
                  const isArchived = Boolean(item.archivedAt);

                  return (
                    <article
                      className={`admin-homework ${isArchived ? "archived" : ""}`}
                      key={item.id}
                    >
                      <div className="admin-homework-main">
                        <span className="subject-tag">
                          <Icon size={14} className="subject-tag-icon" />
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
                        {!isArchived && (
                          <button
                            className="edit-button"
                            title="Редактирай"
                            onClick={() => editHomework(item)}
                          >
                            <Pencil size={15} />
                          </button>
                        )}

                        <button
                          className="archive-button"
                          title={isArchived ? "Възстанови" : "Архивирай"}
                          onClick={() => void setArchived(item.id, !isArchived)}
                        >
                          {isArchived ? (
                            <ArchiveRestore size={15} />
                          ) : (
                            <Archive size={15} />
                          )}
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

            {visibleItems.length > ADMIN_PAGE_SIZE && (
              <div className="admin-pagination">
                <button
                  type="button"
                  className="admin-page-button"
                  disabled={currentPage <= 1}
                  onClick={() => setListPage((page) => Math.max(1, page - 1))}
                  aria-label="Предишна страница"
                >
                  <ChevronLeft size={16} />
                  Назад
                </button>
                <span className="admin-page-status">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="admin-page-button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setListPage((page) => Math.min(totalPages, page + 1))
                  }
                  aria-label="Следваща страница"
                >
                  Напред
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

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
                              onChange={(event) => {
                                clearBgValidity(event);
                                setEditingSubjectName(event.target.value);
                              }}
                              onInvalid={(event) =>
                                setBgValidity(event, {
                                  valueMissing: "Моля, въведете име на предмета.",
                                })
                              }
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
                          <span className="subject-display-name">
                            {subject.name}
                          </span>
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