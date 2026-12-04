import type { FormEvent, InvalidEvent } from "react";

type ValidityMessages = {
  valueMissing?: string;
  typeMismatch?: string;
  tooShort?: string;
};

function tooShortMessage(
  field: HTMLInputElement | HTMLTextAreaElement,
  fallback: string
) {
  const min = field.minLength;
  const current = field.value.length;

  if (min > 0) {
    return `Моля, удължете текста до поне ${min} символа (в момента използвате ${current} ${
      current === 1 ? "символ" : "символа"
    }).`;
  }

  return fallback;
}

export function setBgValidity(
  event: InvalidEvent<HTMLInputElement | HTMLTextAreaElement>,
  messages: ValidityMessages
) {
  const field = event.currentTarget;

  if (field.validity.valueMissing && messages.valueMissing) {
    field.setCustomValidity(messages.valueMissing);
    return;
  }

  if (field.validity.typeMismatch && messages.typeMismatch) {
    field.setCustomValidity(messages.typeMismatch);
    return;
  }

  if (field.validity.tooShort && messages.tooShort) {
    field.setCustomValidity(tooShortMessage(field, messages.tooShort));
    return;
  }

  field.setCustomValidity("");
}

export function clearBgValidity(
  event: FormEvent<HTMLInputElement | HTMLTextAreaElement>
) {
  event.currentTarget.setCustomValidity("");
}

/** Keep Bulgarian minLength messages active while typing (avoids English browser defaults). */
export function syncBgPasswordValidity(
  event: FormEvent<HTMLInputElement | HTMLTextAreaElement>,
  messages: Pick<ValidityMessages, "valueMissing" | "tooShort">
) {
  const field = event.currentTarget;
  field.setCustomValidity("");

  if (field.validity.valueMissing && messages.valueMissing) {
    field.setCustomValidity(messages.valueMissing);
    return;
  }

  if (field.validity.tooShort && messages.tooShort) {
    field.setCustomValidity(tooShortMessage(field, messages.tooShort));
  }
}
