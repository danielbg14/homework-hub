"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { bg } from "react-day-picker/locale";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { clearBgValidity, setBgValidity } from "@/lib/form-validation";
import "react-day-picker/style.css";

type DeadlinePickerProps = {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  required?: boolean;
};

type OpenMenu = "calendar" | "hour" | "minute" | null;

const HOURS = Array.from({ length: 24 }, (_, hour) =>
  String(hour).padStart(2, "0")
);
const MINUTES = Array.from({ length: 60 }, (_, minute) =>
  String(minute).padStart(2, "0")
);

function parseValue(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;

  return {
    date: new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
    hour: match[4],
    minute: match[5],
  };
}

function formatDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function combine(date: Date | undefined, hour: string, minute: string) {
  if (!date) return "";
  return `${formatDateValue(date)}T${hour}:${minute}`;
}

function TimeSelect({
  label,
  value,
  options,
  open,
  onOpenChange,
  onSelect,
}: {
  label: string;
  value: string;
  options: string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (value: string) => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !menuRef.current) return;
    const selected = menuRef.current.querySelector<HTMLElement>(
      '[aria-selected="true"]'
    );
    selected?.scrollIntoView({ block: "center" });
  }, [open, value]);

  return (
    <div className="subject-select deadline-time-select">
      <button
        type="button"
        className={`subject-select-trigger ${open ? "is-open" : ""}`}
        onClick={() => onOpenChange(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
      >
        <span className="subject-select-name">{value}</span>
        <ChevronDown size={16} className="subject-select-chevron" />
      </button>

      {open && (
        <div
          ref={menuRef}
          className="subject-select-menu"
          role="listbox"
          aria-label={label}
        >
          {options.map((option) => {
            const selected = option === value;
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={selected}
                className={`subject-select-option ${
                  selected ? "selected" : ""
                }`}
                onClick={() => {
                  onSelect(option);
                  onOpenChange(false);
                }}
              >
                <span>{option}</span>
                {selected && (
                  <Check size={16} className="subject-select-check" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DeadlinePicker({
  value,
  onChange,
  min,
  required = false,
}: DeadlinePickerProps) {
  const parsed = parseValue(value);
  const minParsed = min ? parseValue(min) : null;
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [hour, setHour] = useState(parsed?.hour ?? "18");
  const [minute, setMinute] = useState(parsed?.minute ?? "00");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = parseValue(value);
    if (!next) return;
    setHour(next.hour);
    setMinute(next.minute);
  }, [value]);

  useEffect(() => {
    if (!openMenu) return;

    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenu(null);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const dateLabel = useMemo(() => {
    if (!parsed?.date) return "Дата";
    return new Intl.DateTimeFormat("bg-BG", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(parsed.date);
  }, [parsed?.date]);

  const disabled = minParsed?.date
    ? { before: minParsed.date }
    : undefined;

  function updateTime(nextHour: string, nextMinute: string) {
    setHour(nextHour);
    setMinute(nextMinute);
    if (parsed?.date) {
      onChange(combine(parsed.date, nextHour, nextMinute));
    }
  }

  return (
    <div className="deadline-fields" ref={rootRef}>
      <div className="subject-select deadline-date-select">
        <button
          type="button"
          className={`subject-select-trigger ${
            openMenu === "calendar" ? "is-open" : ""
          }`}
          onClick={() =>
            setOpenMenu((current) =>
              current === "calendar" ? null : "calendar"
            )
          }
          aria-expanded={openMenu === "calendar"}
          aria-haspopup="dialog"
        >
          <CalendarDays size={17} className="subject-select-icon" />
          <span
            className={
              parsed ? "subject-select-name" : "subject-select-placeholder"
            }
          >
            {dateLabel}
          </span>
          <ChevronDown size={17} className="subject-select-chevron" />
        </button>

        {openMenu === "calendar" && (
          <div className="deadline-calendar" role="dialog" aria-label="Календар">
            <DayPicker
              mode="single"
              locale={bg}
              weekStartsOn={1}
              selected={parsed?.date}
              defaultMonth={parsed?.date ?? minParsed?.date}
              disabled={disabled}
              onSelect={(date) => {
                onChange(combine(date, hour, minute));
                if (date) setOpenMenu(null);
              }}
            />
          </div>
        )}
      </div>

      <div className="deadline-time-group" aria-label="Час (24-часов формат)">
        <TimeSelect
          label="Час"
          value={hour}
          options={HOURS}
          open={openMenu === "hour"}
          onOpenChange={(next) => setOpenMenu(next ? "hour" : null)}
          onSelect={(nextHour) => updateTime(nextHour, minute)}
        />
        <span className="deadline-time-sep" aria-hidden="true">
          :
        </span>
        <TimeSelect
          label="Минути"
          value={minute}
          options={MINUTES}
          open={openMenu === "minute"}
          onOpenChange={(next) => setOpenMenu(next ? "minute" : null)}
          onSelect={(nextMinute) => updateTime(hour, nextMinute)}
        />
      </div>

      <input
        className="deadline-required"
        tabIndex={-1}
        aria-hidden="true"
        value={value}
        required={required}
        onChange={clearBgValidity}
        onInvalid={(event) =>
          setBgValidity(event, {
            valueMissing: "Моля, изберете краен срок.",
          })
        }
      />
    </div>
  );
}
