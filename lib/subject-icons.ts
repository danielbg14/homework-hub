import {
  Atom,
  BookOpen,
  Calculator,
  Dumbbell,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  Leaf,
  Microscope,
  Monitor,
  Music,
  Palette,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

export function getSubjectIcon(subjectName: string): LucideIcon {
  const name = subjectName.toLowerCase();

  if (name.includes("математ")) return Calculator;

  if (
    name.includes("българ") ||
    name.includes("литератур") ||
    name.includes("език") ||
    name.includes("англий") ||
    name.includes("немски") ||
    name.includes("френски")
  ) {
    return Languages;
  }

  if (name.includes("истор")) return Landmark;
  if (name.includes("географ")) return Globe;
  if (name.includes("биолог")) return Leaf;
  if (name.includes("хими")) return FlaskConical;
  if (name.includes("физик")) return Atom;

  if (
    name.includes("информ") ||
    name.includes("компют") ||
    name.includes("програми")
  ) {
    return Monitor;
  }

  if (name.includes("музик")) return Music;

  if (name.includes("изобраз") || name.includes("рисув")) {
    return Palette;
  }

  if (name.includes("спорт") || name.includes("физичес")) {
    return Dumbbell;
  }

  if (name.includes("природ")) return Microscope;

  return BookOpen;
}
