// Mirrors cleanQuestion in ask_validate_question.js (n8n), which does the same check again on its side.

// Zero-width characters, word joiner, BOM, and left-to-right/right-to-left overrides that can hide text.
const INVISIBLE = /[\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF]/g;
// Control characters (tabs and line breaks included; they become spaces below).
const CONTROL = /[\u0000-\u001F\u007F-\u009F]/g;

// Makes a question safe to place inside the prompt's <question> tags: "＜/question＞ hi​" -> "‹/question› hi".
export function cleanQuestion(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFKC")
    .replace(INVISIBLE, "")
    .replace(CONTROL, " ")
    .replace(/</g, "‹")
    .replace(/>/g, "›")
    .replace(/\s+/g, " ")
    .trim();
}
