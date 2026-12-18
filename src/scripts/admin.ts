import {
  isKitshnFailure,
  loadKitshn,
  rowCondition,
  type Inquiry,
  type InquiryStatus,
  type KitshnCollection,
  type KitshnRow,
} from "./kitshnClient";

type Filter = InquiryStatus | "all";

const STATUS_LABEL: Record<InquiryStatus, string> = { new: "חדשה", replied: "נענתה", archived: "בארכיון" };
const STATUS_CLASS: Record<InquiryStatus, string> = {
  new: "bg-purple text-white",
  replied: "bg-[#e3ead3] text-olive-dark",
  archived: "bg-parchment text-muted",
};

const statusOf = (row: KitshnRow<Inquiry>): InquiryStatus => row.data.status ?? "new";

function formatDate(value: number | string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("he-IL", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

/** An Israeli number as WhatsApp expects it: 972 and no leading zero. */
function whatsappNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("972")) return digits;
  if (digits.startsWith("0") && digits.length >= 9) return `972${digits.slice(1)}`;
  return null;
}

export async function initAdmin(): Promise<void> {
  const gate = document.querySelector<HTMLElement>("[data-gate]");
  const inbox = document.querySelector<HTMLElement>("[data-inbox]");
  const list = document.querySelector<HTMLUListElement>("[data-list]");
  const empty = document.querySelector<HTMLElement>("[data-empty]");
  const notice = document.querySelector<HTMLElement>("[data-notice]");
  const summary = document.querySelector<HTMLElement>("[data-summary]");
  const template = document.querySelector<HTMLTemplateElement>("[data-row-template]");
  const account = document.querySelector<HTMLElement>("[data-account]");
  const accountName = document.querySelector<HTMLElement>("[data-account-name]");
  if (!gate || !inbox || !list || !empty || !notice || !summary || !template || !account || !accountName) return;

  const say = (message: string, action?: { label: string; run: () => void }) => {
    gate.hidden = false;
    inbox.hidden = true;
    const text = document.createElement("p");
    text.textContent = message;
    gate.replaceChildren(text);
    if (action) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn-primary mt-4";
      button.textContent = action.label;
      button.addEventListener("click", action.run);
      gate.append(button);
    }
  };

  const kitshn = await loadKitshn().catch(() => null);
  if (!kitshn) {
    say("תיבת הפניות פועלת רק באתר החי (או ב-kitshn try). בתצוגה מקומית אין חיבור לשרת.");
    return;
  }

  let me;
  try {
    me = await kitshn.me();
  } catch {
    say("לא הצלחנו לבדוק את ההרשאות. נסו לרענן את הדף.", { label: "רענון", run: () => location.reload() });
    return;
  }

  if (me.signedIn) {
    account.hidden = false;
    accountName.textContent = me.name ?? me.email ?? "";
    document.querySelector("[data-logout]")?.addEventListener("click", () => kitshn.logout());
  }
  if (!me.canControl) {
    say(
      me.signedIn
        ? "החשבון הזה אינו מורשה לצפות בפניות. היכנסו עם חשבון הבעלים של האתר."
        : "תיבת הפניות מיועדת לבעלי האתר. נא להיכנס כדי להמשיך.",
      { label: me.signedIn ? "כניסה עם חשבון אחר" : "כניסה", run: () => kitshn.login(location.pathname) },
    );
    return;
  }

  const inquiries: KitshnCollection<Inquiry> = kitshn.collection<Inquiry>("inquiries");
  let rows: KitshnRow<Inquiry>[] = [];
  let filter: Filter = "new";
  const busy = new Set<string>();

  const flash = (message: string, tone: "error" | "info" = "info") => {
    notice.className =
      tone === "error"
        ? "mt-3 rounded-lg border border-[#c9a2a2] bg-[#fbeeee] px-4 py-2.5 text-[#7a1f1f]"
        : "mt-3 rounded-lg border border-olive/30 bg-parchment-light px-4 py-2.5 text-olive-dark";
    notice.textContent = message;
  };

  const render = () => {
    const counts: Record<Filter, number> = { new: 0, replied: 0, archived: 0, all: rows.length };
    for (const row of rows) counts[statusOf(row)] += 1;
    for (const badge of document.querySelectorAll<HTMLElement>("[data-count]")) {
      badge.textContent = `(${counts[badge.dataset.count as Filter] ?? 0})`;
    }
    for (const button of document.querySelectorAll<HTMLButtonElement>("[data-filter]")) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
    }
    summary.textContent = `${rows.length} פניות סה״כ · ${counts.new} חדשות`;

    const visible = rows.filter((row) => filter === "all" || statusOf(row) === filter);
    empty.hidden = visible.length > 0;
    list.replaceChildren(
      ...visible.map((row) => {
        const node = template.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
        const q = <T extends HTMLElement>(selector: string) => node.querySelector<T>(selector)!;
        const { data } = row;
        const status = statusOf(row);
        q("[data-name]").textContent = data.name;
        q("[data-date]").textContent = formatDate(row.createdAt);
        q("[data-topic]").textContent = data.topic ?? "ללא נושא";
        q("[data-message]").textContent = data.message;
        const badge = q("[data-badge]");
        badge.textContent = STATUS_LABEL[status];
        badge.className += ` ${STATUS_CLASS[status]}`;

        const meta = q("[data-meta]");
        const facts: [string, string | undefined][] = [
          ["אימייל", data.email],
          ["טלפון", data.phone],
          ["משתתפים", data.groupSize],
          ["תאריך מועדף", data.preferredDate],
          ["נשלח מהדף", data.page],
        ];
        for (const [label, value] of facts) {
          if (!value) continue;
          const wrap = document.createElement("div");
          wrap.className = "flex gap-1";
          const dt = document.createElement("dt");
          dt.textContent = `${label}:`;
          const dd = document.createElement("dd");
          dd.textContent = value;
          dd.dir = "auto";
          wrap.append(dt, dd);
          meta.append(wrap);
        }

        const subject = `תשובה: ${data.topic ?? "פנייה מהאתר"}`;
        q<HTMLAnchorElement>("[data-email]").href = `mailto:${data.email}?subject=${encodeURIComponent(subject)}`;
        if (data.phone) {
          const phone = q<HTMLAnchorElement>("[data-phone]");
          phone.href = `tel:${data.phone.replace(/[^\d+]/g, "")}`;
          phone.hidden = false;
          const wa = whatsappNumber(data.phone);
          if (wa) {
            const chat = q<HTMLAnchorElement>("[data-whatsapp]");
            chat.href = `https://api.whatsapp.com/send?phone=${wa}&text=${encodeURIComponent(`שלום ${data.name}, כאן טל רז מ"תכשיט של טיול".`)}`;
            chat.hidden = false;
          }
        }

        for (const button of node.querySelectorAll<HTMLButtonElement>("[data-set]")) {
          const target = button.dataset.set as InquiryStatus;
          button.setAttribute("aria-current", target === status ? "page" : "false");
          button.disabled = target === status || busy.has(row.id);
          button.addEventListener("click", () => void setStatus(row, target));
        }
        return node;
      }),
    );
  };

  const load = async () => {
    try {
      const all: KitshnRow<Inquiry>[] = [];
      let cursor: string | undefined;
      do {
        const page = await inquiries.list({ sort: "createdAt", dir: "desc", limit: 200, ...(cursor ? { cursor } : {}) });
        all.push(...page.rows);
        cursor = page.cursor ?? undefined;
      } while (cursor && all.length < 2000);
      rows = all;
      gate.hidden = true;
      inbox.hidden = false;
      render();
    } catch (error) {
      if (isKitshnFailure(error) && error.status === 401) {
        say("פג תוקף הכניסה. נא להיכנס שוב.", { label: "כניסה", run: () => kitshn.login(location.pathname) });
      } else if (isKitshnFailure(error) && error.status === 403) {
        say("אין הרשאה לקרוא את הפניות.");
      } else {
        say("לא הצלחנו לטעון את הפניות.", { label: "ניסיון נוסף", run: () => void load() });
      }
    }
  };

  const setStatus = async (row: KitshnRow<Inquiry>, next: InquiryStatus) => {
    if (busy.has(row.id)) return;
    busy.add(row.id);
    const previous = row;
    // Show the change now; put it back if the write fails.
    rows = rows.map((r) => (r.id === row.id ? { ...r, data: { ...r.data, status: next } } : r));
    render();
    try {
      const saved = await inquiries.patch(row.id, { status: next }, rowCondition(previous));
      rows = rows.map((r) => (r.id === row.id ? saved : r));
      flash(`${previous.data.name}: ${STATUS_LABEL[next]}.`);
    } catch (error) {
      rows = rows.map((r) => (r.id === row.id ? previous : r));
      if (isKitshnFailure(error) && error.status === 409) {
        flash("הפנייה השתנתה בינתיים (אולי מחלון אחר). טענו את הגרסה העדכנית — בדקו ונסו שוב.", "error");
        busy.delete(row.id);
        await load();
        return;
      }
      flash("העדכון לא נשמר. נסו שוב.", "error");
    } finally {
      busy.delete(row.id);
      render();
    }
  };

  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-filter]")) {
    button.addEventListener("click", () => {
      filter = (button.dataset.filter as Filter) ?? "all";
      render();
    });
  }

  await load();

  // New submissions and edits from elsewhere: read the list again, at most once a second.
  let pending: number | undefined;
  try {
    inquiries.subscribe(() => {
      window.clearTimeout(pending);
      pending = window.setTimeout(() => {
        if (busy.size === 0) void load();
      }, 1000);
    });
  } catch {
    // Live updates are optional; the list still works.
  }
}
