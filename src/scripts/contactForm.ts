import { loadKitshnSdk, submitCollectionRow } from "kitshn-cms/client";
import { sanitizeUrl } from "kitshn-cms/hydrate";
import { emailToMailtoHref, whatsappLink } from "../lib/content";

/** One row of the Active Site `inquiries` collection (see kitshn.recipe.ts). */
export interface Inquiry {
  [field: string]: string | undefined;
  name: string;
  email: string;
  message: string;
  phone?: string;
  topic?: string;
  groupSize?: string;
  preferredDate?: string;
  page?: string;
  status?: "new" | "replied" | "archived";
}

type Tone = "success" | "error" | "info";

const toneClass: Record<Tone, string> = {
  success: "rounded-lg border border-olive/40 bg-[#eef3e4] px-4 py-3 text-[1rem] text-olive-dark",
  error: "rounded-lg border border-[#c9a2a2] bg-[#fbeeee] px-4 py-3 text-[1rem] text-[#7a1f1f]",
  info: "rounded-lg border border-purple/25 bg-parchment-light px-4 py-3 text-[1rem] text-purple",
};

/** A phone number may hold digits, spaces, `+`, `-`, `.` and parentheses, with at least 7 digits. */
const PHONE_CHARS = /^[0-9+().\s-]+$/;
const MIN_PHONE_DIGITS = 7;

/** Marks an optional, non-empty phone field invalid unless it looks like a phone number. */
function checkPhone(field: HTMLInputElement): void {
  const value = field.value.trim();
  const digits = value.replace(/\D/g, "").length;
  const valid = !value || (PHONE_CHARS.test(value) && digits >= MIN_PHONE_DIGITS);
  field.setCustomValidity(valid ? "" : "מספר טלפון לא תקין");
}

/** What to fix in each field, in form order, for the error summary above the submit button. */
const fieldHints: Record<string, string> = {
  name: "שם מלא",
  phone: "מספר טלפון תקין עם 7 ספרות לפחות (או להשאיר ריק)",
  email: "כתובת אימייל תקינה",
  message: "הודעה",
};

function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Selects `topic` in the subject list, adding it at the top when the page that linked here named its own subject. */
function preselectTopic(select: HTMLSelectElement, topic: string | null): void {
  const wanted = topic?.trim().slice(0, 120);
  if (!wanted) return;
  const existing = [...select.options].find((option) => option.value === wanted);
  if (existing) {
    existing.selected = true;
    return;
  }
  const option = new Option(wanted, wanted, true, true);
  const group = document.createElement("optgroup");
  group.label = "הנושא שבחרתם";
  group.append(option);
  select.prepend(group);
}

function whatsappText(data: Inquiry): string {
  const lines = [
    `שלום טל, שמי ${data.name}.`,
    data.topic ? `נושא: ${data.topic}` : "",
    data.groupSize ? `מספר משתתפים: ${data.groupSize}` : "",
    data.preferredDate ? `תאריך מועדף: ${data.preferredDate}` : "",
    data.message,
    data.phone ? `טלפון: ${data.phone}` : "",
    `אימייל: ${data.email}`,
  ];
  return lines.filter(Boolean).join("\n");
}

export function initInquiryForm(): void {
  const form = document.querySelector<HTMLFormElement>("[data-inquiry-form]");
  if (!form) return;
  const status = form.querySelector<HTMLElement>("[data-form-status]");
  const submit = form.querySelector<HTMLButtonElement>("[data-submit]");
  const submitLabel = form.querySelector<HTMLElement>("[data-submit-label]");
  const topic = form.querySelector<HTMLSelectElement>("select[name=topic]");
  const date = form.querySelector<HTMLInputElement>("input[name=preferredDate]");
  const fallback = form.querySelector<HTMLAnchorElement>("[data-whatsapp-fallback]");
  const phone = form.querySelector<HTMLInputElement>("input[name=phone]");
  if (!status || !submit || !submitLabel || !topic) return;
  const fields = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")].filter(
    (field) => field.name !== "website" && field.type !== "hidden",
  );

  if (date) date.min = localToday();
  preselectTopic(topic, new URLSearchParams(location.search).get("topic"));
  // Load the client early so the first submit is quick; a failure is handled on submit.
  void loadKitshnSdk();
  // The CMS keeps these attributes current when the contact details are edited.
  const contact = () => ({
    whatsapp: form.dataset.whatsapp ?? "",
    email: form.dataset.email ?? "",
    phone: form.dataset.phone ?? "",
  });

  const show = (tone: Tone, message: string, links: { label: string; href: string }[] = []) => {
    status.className = toneClass[tone];
    const text = document.createElement("p");
    text.textContent = message;
    status.replaceChildren(text);
    if (links.length) {
      const row = document.createElement("p");
      row.className = "mt-2 flex flex-wrap gap-x-4 gap-y-1 font-medium";
      for (const link of links) {
        const safe = sanitizeUrl(link.href, { allowMailTel: true });
        if (!safe || safe === "#") continue;
        const a = document.createElement("a");
        a.setAttribute("href", safe);
        a.textContent = link.label;
        a.className = "underline underline-offset-4";
        if (safe.startsWith("http")) {
          a.target = "_blank";
          a.rel = "noopener";
        }
        row.append(a);
      }
      status.append(row);
    }
  };

  const read = (): Inquiry => {
    const values = new FormData(form);
    const get = (key: string) => String(values.get(key) ?? "").trim();
    const data: Inquiry = { name: get("name"), email: get("email"), message: get("message"), status: "new", page: location.pathname + location.search };
    for (const key of ["phone", "topic", "groupSize", "preferredDate"] as const) {
      const value = get(key);
      if (value) data[key] = value;
    }
    return data;
  };

  const syncFallback = () => {
    if (!fallback) return;
    const data = read();
    fallback.setAttribute("href", whatsappLink(contact().whatsapp, data.name || data.message ? whatsappText(data) : undefined));
  };
  form.addEventListener("input", syncFallback);
  form.addEventListener("change", syncFallback);
  syncFallback();

  // Editing a field clears its error mark; the next submit checks it again.
  form.addEventListener("input", (event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
    if (field === phone) field.setCustomValidity("");
    field.removeAttribute("aria-invalid");
  });

  /** Marks invalid fields, shows what to fix and focuses the first one; true when the form is valid. */
  const validate = (): boolean => {
    if (phone) checkPhone(phone);
    const invalid = fields.filter((field) => !field.checkValidity());
    for (const field of fields) {
      if (invalid.includes(field)) field.setAttribute("aria-invalid", "true");
      else field.removeAttribute("aria-invalid");
    }
    if (!invalid.length) return true;
    const hints = invalid.map((field) => fieldHints[field.name]).filter(Boolean);
    show("error", hints.length ? `נא לתקן: ${hints.join(", ")}.` : "נא לבדוק את השדות המסומנים.");
    invalid[0]?.focus();
    return false;
  };

  let sending = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;

    if (!validate()) return;

    const data = read();
    const chat = whatsappLink(contact().whatsapp, whatsappText(data));
    const mailBase = emailToMailtoHref(contact().email);
    const mail = mailBase
      ? `${mailBase}?subject=${encodeURIComponent(data.topic ?? "פנייה מהאתר")}&body=${encodeURIComponent(whatsappText(data))}`
      : "#";
    const fallbacks = [
      { label: "שליחה בוואטסאפ", href: chat },
      { label: "שליחה במייל", href: mail },
    ];

    // A bot filled the hidden field: answer as if sent, store nothing.
    if (String(new FormData(form).get("website") ?? "")) {
      form.reset();
      show("success", "תודה! הפנייה התקבלה.");
      return;
    }

    sending = true;
    submit.disabled = true;
    submitLabel.textContent = "שולחים…";
    show("info", "שולחים את הפנייה…");

    try {
      const result = await submitCollectionRow("inquiries", data);
      if (result.ok) {
        form.reset();
        if (date) date.min = localToday();
        syncFallback();
        show("success", `תודה ${data.name}! הפנייה התקבלה ואחזור אליכם בהקדם. לשאלה דחופה: ${contact().phone}.`);
      } else if (result.reason === "unavailable") {
        show("error", "לא הצלחנו להגיע לשרת הטפסים כרגע. הפרטים שלכם לא נשלחו — אפשר לשלוח אותם בלחיצה:", fallbacks);
      } else if (result.reason === "rate_limited") {
        show("error", "נשלחו כמה פניות ברצף מהדפדפן הזה. נסו שוב בעוד כמה דקות, או שלחו עכשיו:", fallbacks);
      } else if (result.status === 413) {
        show("error", "ההודעה ארוכה מדי. נא לקצר אותה ולנסות שוב.");
      } else if (result.status === 400) {
        show("error", "חלק מהפרטים לא תקינים. בדקו את השדות ונסו שוב, או שלחו בדרך אחרת:", fallbacks);
      } else if (typeof result.status === "number") {
        show("error", "הפנייה לא נשלחה בגלל תקלה זמנית. אפשר לנסות שוב, או לשלוח עכשיו:", fallbacks);
      } else {
        // No answer: the row may or may not have been stored.
        show("error", "החיבור נקטע ולא ידוע אם הפנייה התקבלה. כדי לוודא, שלחו אותה גם כאן:", fallbacks);
      }
    } finally {
      sending = false;
      submit.disabled = false;
      submitLabel.textContent = "שליחת הפנייה";
    }
  });
}
