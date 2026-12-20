#!/usr/bin/env node
/**
 * CLI helper for tal-raz.com authoritative SiteDO CMS (`cms`, `cms_drafts`, `cms_submissions`).
 * Zero extra dependencies (Node 20+ built-in fetch + node:child_process + node:fs).
 *
 * Commands:
 *   node scripts/cms.mjs export [out.json]
 *   node scripts/cms.mjs list-drafts [--json]
 *   node scripts/cms.mjs pull-cache [out.json]
 *   node scripts/cms.mjs draft-set --id <slug> [--title "<title>"] --section <sec> --file <json> [--preview-url <url>] [--pr <num>] [--branch <name>]
 *   node scripts/cms.mjs submit --draft <slug> --section <sec> --file <json> [--note "<note>"] [--title "<title>"]
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const DEFAULT_ORIGIN = "https://tal-raz.com";
const FALLBACK_ORIGIN = "https://tal-raz.yarden-zamir.com";
const CARD_ID = process.env.CMS_CARD_ID?.trim() || "app-tal-raz-com-1502387960-prod";
const VALID_SECTIONS = new Set(["site", "pages", "tours", "jewelry"]);
const DRAFT_ID_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const MAX_ROW_BYTES = 240 * 1024;
const TIMEOUT_MS = 15_000;

function die(message, code = 1) {
  console.error(`cms: ${message}`);
  process.exit(code);
}

function usage() {
  console.log(`Usage:
  node scripts/cms.mjs export [out.json]
  node scripts/cms.mjs list-drafts [--json]
  node scripts/cms.mjs pull-cache [out.json]
  node scripts/cms.mjs draft-set --id <slug> [--title "<title>"] --section <sec> --file <json> [--preview-url <url>] [--pr <num>] [--branch <name>]
  node scripts/cms.mjs submit --draft <slug> --section <sec> --file <json> [--note "<note>"] [--title "<title>"]

Environment:
  CMS_ORIGIN        Override live site origin (default: ${DEFAULT_ORIGIN})
  CMS_CARD_ID       Override kitshn site card ID (default: ${CARD_ID})
  CMS_SUBMIT_TOKEN  Optional bearer token for POST /_kitshn/in/submit instead of kitshn CLI`);
}

function parseFlags(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--") {
      positional.push(...argv.slice(i + 1));
      break;
    }
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      if (eq !== -1) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        const key = arg.slice(2);
        const next = argv[i + 1];
        if (next === undefined || next.startsWith("--")) {
          flags[key] = true;
        } else {
          flags[key] = next;
          i++;
        }
      }
    } else {
      positional.push(arg);
    }
  }
  return { flags, positional };
}

function sanitizeOrigin(raw) {
  let url;
  try {
    url = new URL(String(raw ?? "").trim());
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  if (url.protocol === "https:") return url.origin;
  if (url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost")) return url.origin;
  return null;
}

function sanitizePreviewUrl(raw) {
  const text = String(raw ?? "").trim();
  if (!text || /[\u0000-\u001f\u007f\\]/.test(text)) return null;
  let url;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  if (url.protocol === "https:") return url.href;
  if (url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost")) return url.href;
  return null;
}

async function fetchJson(url, init = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      headers: { accept: "application/json", ...(init.headers ?? {}) },
      signal: controller.signal,
    });
    if (res.status === 404) return { status: 404, ok: false, body: null };
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    return { status: res.status, ok: res.ok, body };
  } finally {
    clearTimeout(timer);
  }
}

async function resolveOriginAndManifest() {
  const explicit = process.env.CMS_ORIGIN?.trim() || "";
  if (explicit) {
    const origin = sanitizeOrigin(explicit);
    if (!origin) die(`Invalid CMS_ORIGIN "${explicit}". Use https:// or localhost.`);
    const res = await fetchJson(`${origin}/_kitshn/data/cms/manifest`);
    if (!res.ok || !res.body?.data?.sections) {
      die(`Could not read CMS manifest from ${origin} (HTTP ${res.status}).`);
    }
    return { origin, manifestRow: res.body };
  }

  const candidates = [DEFAULT_ORIGIN, FALLBACK_ORIGIN];
  const errors = [];
  for (const origin of candidates) {
    try {
      const res = await fetchJson(`${origin}/_kitshn/data/cms/manifest`);
      if (res.ok && res.body?.data?.sections) {
        if (origin !== DEFAULT_ORIGIN) {
          console.error(`cms: ${DEFAULT_ORIGIN} did not return a kitshn CMS manifest; using ${origin}.`);
        }
        return { origin, manifestRow: res.body };
      }
      errors.push(`${origin} (HTTP ${res.status})`);
    } catch (err) {
      errors.push(`${origin} (${err instanceof Error ? err.message : String(err)})`);
    }
  }
  die(`Could not read live CMS manifest from ${errors.join(" or ")}.`);
}

function extractSectionValue(row) {
  if (!row || typeof row !== "object") return undefined;
  const data = row.data;
  if (data && typeof data === "object" && Object.hasOwn(data, "value")) return data.value;
  return data;
}

async function fetchLiveSections(origin, manifestRow) {
  const sectionsMap = manifestRow?.data?.sections ?? {};
  const entries = await Promise.all(
    Object.entries(sectionsMap).map(async ([secId, rowId]) => {
      const res = await fetchJson(`${origin}/_kitshn/data/cms/${encodeURIComponent(rowId)}`);
      if (!res.ok) die(`Failed to fetch cms/${rowId} for section "${secId}" (HTTP ${res.status}).`);
      return [secId, extractSectionValue(res.body)];
    }),
  );
  return Object.fromEntries(entries);
}

async function listCollectionRowsPublic(origin, collection) {
  const rows = [];
  let cursor = null;
  for (let page = 0; page < 50; page++) {
    const qs = new URLSearchParams({ limit: "200" });
    if (cursor) qs.set("cursor", cursor);
    const res = await fetchJson(`${origin}/_kitshn/data/${encodeURIComponent(collection)}?${qs.toString()}`);
    if (res.status === 404) return { exists: false, rows: [] };
    if (!res.ok) die(`Failed to list ${collection} from ${origin} (HTTP ${res.status}).`);
    const batch = Array.isArray(res.body?.rows) ? res.body.rows : [];
    rows.push(...batch);
    cursor = typeof res.body?.cursor === "string" && res.body.cursor ? res.body.cursor : null;
    if (!cursor || batch.length === 0) break;
  }
  return { exists: true, rows };
}

function resolveDraftsFromRows(allRows) {
  const byId = new Map(allRows.map((row) => [row.id, row]));
  const drafts = [];
  for (const row of allRows) {
    if (typeof row?.id !== "string" || !row.id.startsWith("draft-")) continue;
    const data = row.data && typeof row.data === "object" ? row.data : {};
    const id = row.id.slice("draft-".length);
    const inline = data.sections && typeof data.sections === "object" ? data.sections : {};
    const sectionKeys = data.sectionKeys && typeof data.sectionKeys === "object" ? data.sectionKeys : {};
    const resolvedSections = {};
    for (const [secId, val] of Object.entries(inline)) {
      if (secId && secId !== "__proto__" && val !== undefined) resolvedSections[secId] = val;
    }
    for (const [secId, key] of Object.entries(sectionKeys)) {
      if (!secId || secId === "__proto__" || typeof key !== "string") continue;
      const secRow = byId.get(key);
      const val = extractSectionValue(secRow);
      if (val !== undefined) resolvedSections[secId] = val;
    }
    drafts.push({
      id,
      rowId: row.id,
      title: typeof data.title === "string" && data.title.trim() ? data.title.trim() : id,
      baseRevision: typeof data.baseRevision === "string" ? data.baseRevision : null,
      schemaVersion: typeof data.schemaVersion === "number" ? data.schemaVersion : 1,
      code: data.code ?? null,
      sectionIds: Object.keys(resolvedSections).sort(),
      sectionKeys,
      updatedAt:
        typeof data.updatedAt === "string" && data.updatedAt
          ? data.updatedAt
          : typeof row.updatedAt === "number"
            ? new Date(row.updatedAt).toISOString()
            : "",
      revision: typeof row.revision === "string" ? row.revision : null,
      version: typeof row.version === "number" ? row.version : 0,
      sections: resolvedSections,
    });
  }
  drafts.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "") || a.id.localeCompare(b.id));
  return drafts;
}

function runKitshnMutate(payload, { allowError = false } = {}) {
  const input = JSON.stringify(payload);
  const res = spawnSync("kitshn", ["op", "site.rows_mutate", "--input", "-"], {
    input,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  });
  if (res.error) {
    if (allowError) return null;
    if (res.error.code === "ENOENT") {
      die(
        `The "kitshn" CLI is not installed or not in PATH.\n` +
          `Install it first: https://kitshn.com/install/\n` +
          `Then sign in with: kitshn login`,
      );
    }
    die(`Failed to invoke kitshn CLI: ${res.error.message}`);
  }
  if (res.status !== 0) {
    if (allowError) return null;
    const details = (res.stderr || res.stdout || "").trim();
    die(`kitshn op site.rows_mutate failed (exit ${res.status})${details ? `:\n${details}` : "."}`);
  }
  const stdout = (res.stdout || "").trim();
  try {
    return stdout ? JSON.parse(stdout) : null;
  } catch {
    return stdout;
  }
}

function readSectionPayload(filePath, section) {
  let rawText;
  try {
    rawText = filePath === "-" ? readFileSync(0, "utf8") : readFileSync(resolve(process.cwd(), filePath), "utf8");
  } catch (err) {
    die(`Could not read --file "${filePath}": ${err instanceof Error ? err.message : String(err)}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    die(`Invalid JSON in "${filePath}": ${err instanceof Error ? err.message : String(err)}`);
  }
  if (section === "tours" && Array.isArray(parsed)) {
    parsed = { items: parsed };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    die(`Section "${section}" payload must be a JSON object${section === "tours" ? " (or array of tours)" : ""}.`);
  }
  const bytes = Buffer.byteLength(JSON.stringify(parsed), "utf8");
  if (bytes > MAX_ROW_BYTES) {
    die(`Section "${section}" is ${bytes} bytes (max ${MAX_ROW_BYTES} bytes to stay below kitshn's 256 KiB row cap).`);
  }
  return parsed;
}

function newDraftSectionKey(draftId, sectionId) {
  const dSlug = draftId.slice(0, 18).replace(/-+$/g, "") || "d";
  const sSlug = sectionId.replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 16) || "s";
  const stamp = `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;
  return `dsec-${dSlug}-${sSlug}-${stamp}`.slice(0, 64);
}

async function cmdExport(positional) {
  const { origin, manifestRow } = await resolveOriginAndManifest();
  const cms = await fetchLiveSections(origin, manifestRow);
  const { rows: draftRows } = await listCollectionRowsPublic(origin, "cms_drafts");
  const drafts = resolveDraftsFromRows(draftRows);
  const payload = {
    exportedAt: new Date().toISOString(),
    origin,
    manifestRevision: manifestRow.revision ?? null,
    manifest: manifestRow.data,
    cms,
    drafts,
  };
  const json = `${JSON.stringify(payload, null, 2)}\n`;
  if (positional[0]) {
    const outPath = resolve(process.cwd(), positional[0]);
    writeFileSync(outPath, json, "utf8");
    console.error(
      `Exported ${Object.keys(cms).length} live sections and ${drafts.length} draft(s) from ${origin} → ${positional[0]}`,
    );
  } else {
    process.stdout.write(json);
  }
}

async function cmdListDrafts(flags) {
  const { origin } = await resolveOriginAndManifest();
  const { exists, rows } = await listCollectionRowsPublic(origin, "cms_drafts");
  const drafts = resolveDraftsFromRows(rows);
  if (flags.json) {
    process.stdout.write(`${JSON.stringify(drafts, null, 2)}\n`);
    return;
  }
  if (!exists) {
    console.log(`No open drafts (cms_drafts collection is not yet active on ${origin}).`);
    return;
  }
  if (drafts.length === 0) {
    console.log("No open drafts.");
    return;
  }
  for (const draft of drafts) {
    const extras = [];
    if (draft.code?.branch) extras.push(`branch=${draft.code.branch}`);
    if (draft.code?.pullRequest) extras.push(`pr=#${draft.code.pullRequest}`);
    if (draft.code?.previewUrl) extras.push(`preview=${draft.code.previewUrl}`);
    const sectionsStr = draft.sectionIds.length ? draft.sectionIds.join(",") : "(none)";
    console.log(
      `${draft.id}\t${draft.title}\tsections=[${sectionsStr}]\tupdated=${draft.updatedAt || "-"}${extras.length ? `\t${extras.join(" ")}` : ""}`,
    );
  }
}

async function cmdPullCache(positional) {
  const { origin, manifestRow } = await resolveOriginAndManifest();
  const cms = await fetchLiveSections(origin, manifestRow);
  const outPath = resolve(process.cwd(), positional[0] || ".cms-cache.json");
  const payload = {
    fetchedAt: new Date().toISOString(),
    origin,
    manifestRevision: manifestRow.revision ?? null,
    cms,
  };
  writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.error(
    `Saved ${Object.keys(cms).length} live sections from ${origin} → ${positional[0] || ".cms-cache.json"} (use CMS_OFFLINE=1 for offline dev/build).`,
  );
}

async function cmdDraftSet(flags) {
  const id = typeof flags.id === "string" ? flags.id.trim() : "";
  const section = typeof flags.section === "string" ? flags.section.trim() : "";
  const file = typeof flags.file === "string" ? flags.file.trim() : "";
  const titleFlag = typeof flags.title === "string" ? flags.title.trim() : "";
  const previewUrlFlag = typeof flags["preview-url"] === "string" ? flags["preview-url"].trim() : "";
  const branchFlag = typeof flags.branch === "string" ? flags.branch.trim() : "";
  const prFlag = typeof flags.pr === "string" ? flags.pr.trim() : "";

  if (!DRAFT_ID_RE.test(id)) die(`--id "${id}" must match [a-z0-9][a-z0-9-]{0,39}.`);
  if (!VALID_SECTIONS.has(section)) die(`--section must be one of: ${[...VALID_SECTIONS].join(", ")}.`);
  if (!file) die("--file <path|-> is required.");

  let previewUrl;
  if (previewUrlFlag) {
    previewUrl = sanitizePreviewUrl(previewUrlFlag);
    if (!previewUrl) die(`Invalid --preview-url "${previewUrlFlag}". Use https:// or local http://127.0.0.1 / http://localhost.`);
  }
  let pullRequest;
  if (prFlag) {
    const parsedPr = Number(prFlag);
    if (!Number.isInteger(parsedPr) || parsedPr <= 0) die(`--pr "${prFlag}" must be a positive integer.`);
    pullRequest = parsedPr;
  }

  const value = readSectionPayload(file, section);
  const { origin, manifestRow } = await resolveOriginAndManifest();
  const rowId = `draft-${id}`;
  const existingRes = await fetchJson(`${origin}/_kitshn/data/cms_drafts/${encodeURIComponent(rowId)}`);
  if (existingRes.status !== 404 && !existingRes.ok) {
    die(`Failed to inspect existing cms_drafts/${rowId} (HTTP ${existingRes.status}).`);
  }
  const existing = existingRes.ok ? existingRes.body : null;
  const existingData = existing?.data && typeof existing.data === "object" ? existing.data : {};

  // Write immutable section row first so large sections never hit the 256 KiB cap and never get shadowed by sectionKeys.
  const sectionRowId = newDraftSectionKey(id, section);
  runKitshnMutate({
    cardId: CARD_ID,
    collection: "cms_drafts",
    action: "create",
    id: sectionRowId,
    data: { draftId: id, sectionId: section, value },
  });

  const existingSectionKeys =
    existingData.sectionKeys && typeof existingData.sectionKeys === "object" ? { ...existingData.sectionKeys } : {};
  const previousSectionKey = typeof existingSectionKeys[section] === "string" ? existingSectionKeys[section] : null;
  existingSectionKeys[section] = sectionRowId;

  const existingInline =
    existingData.sections && typeof existingData.sections === "object" ? { ...existingData.sections } : {};
  const hadInlineForSection = Object.hasOwn(existingInline, section);
  delete existingInline[section];

  const existingCode = existingData.code && typeof existingData.code === "object" ? { ...existingData.code } : {};
  if (branchFlag) existingCode.branch = branchFlag;
  if (pullRequest !== undefined) existingCode.pullRequest = pullRequest;
  if (previewUrl) existingCode.previewUrl = previewUrl;
  const code = Object.keys(existingCode).length ? existingCode : undefined;

  const title = titleFlag || (typeof existingData.title === "string" && existingData.title.trim()) || id;
  const now = new Date().toISOString();

  if (existing) {
    // RFC 7396 merge patch: explicitly null out removed inline section key so sectionKeys stays authoritative.
    const sectionsPatch = hadInlineForSection
      ? Object.keys(existingInline).length
        ? { [section]: null }
        : null
      : undefined;
    const patchBody = {
      id,
      title,
      baseRevision:
        typeof existingData.baseRevision === "string" && existingData.baseRevision
          ? existingData.baseRevision
          : (manifestRow.revision ?? null),
      schemaVersion: typeof existingData.schemaVersion === "number" ? existingData.schemaVersion : 1,
      ...(code ? { code } : {}),
      ...(sectionsPatch !== undefined ? { sections: sectionsPatch } : {}),
      sectionKeys: { [section]: sectionRowId },
      updatedAt: now,
    };
    runKitshnMutate({
      cardId: CARD_ID,
      collection: "cms_drafts",
      action: "patch",
      id: rowId,
      patch: patchBody,
      ifVersion: existing.revision ?? existing.version,
    });
    if (previousSectionKey && previousSectionKey !== sectionRowId) {
      runKitshnMutate(
        {
          cardId: CARD_ID,
          collection: "cms_drafts",
          action: "delete",
          id: previousSectionKey,
        },
        { allowError: true },
      );
    }
  } else {
    const createData = {
      id,
      title,
      baseRevision: manifestRow.revision ?? null,
      schemaVersion: 1,
      ...(code ? { code } : {}),
      sectionKeys: existingSectionKeys,
      updatedAt: now,
    };
    runKitshnMutate({
      cardId: CARD_ID,
      collection: "cms_drafts",
      action: "create",
      id: rowId,
      data: createData,
    });
  }

  console.log(`${existing ? "Updated" : "Created"} draft "${id}" (${section} → ${sectionRowId}).`);
  console.log(`Preview: ${origin}/?draft=${id}`);
  if (code?.previewUrl) console.log(`Linked redesign preview: ${code.previewUrl}`);
}

async function cmdSubmit(flags) {
  const draftId = typeof flags.draft === "string" ? flags.draft.trim() : "";
  const section = typeof flags.section === "string" ? flags.section.trim() : "";
  const file = typeof flags.file === "string" ? flags.file.trim() : "";
  const note = typeof flags.note === "string" ? flags.note.trim() : "";
  const title = typeof flags.title === "string" && flags.title.trim() ? flags.title.trim() : draftId;

  if (!DRAFT_ID_RE.test(draftId)) die(`--draft "${draftId}" must match [a-z0-9][a-z0-9-]{0,39}.`);
  if (!VALID_SECTIONS.has(section)) die(`--section must be one of: ${[...VALID_SECTIONS].join(", ")}.`);
  if (!file) die("--file <path|-> is required.");

  const value = readSectionPayload(file, section);
  const { origin, manifestRow } = await resolveOriginAndManifest();
  const data = {
    draftId,
    title,
    baseRevision: manifestRow.revision ?? null,
    schemaVersion: 1,
    ...(note ? { note } : {}),
    sections: { [section]: value },
  };

  const bytes = Buffer.byteLength(JSON.stringify(data), "utf8");
  if (bytes > MAX_ROW_BYTES) {
    die(`Submission payload is ${bytes} bytes (max ${MAX_ROW_BYTES} bytes).`);
  }

  const submitToken = process.env.CMS_SUBMIT_TOKEN?.trim() || "";
  if (submitToken) {
    const res = await fetchJson(`${origin}/_kitshn/in/submit`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${submitToken}`,
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      die(`POST ${origin}/_kitshn/in/submit failed (HTTP ${res.status}).`);
    }
    console.log(`Submitted section "${section}" for draft "${draftId}" via /_kitshn/in/submit.`);
  } else {
    runKitshnMutate({
      cardId: CARD_ID,
      collection: "cms_submissions",
      action: "create",
      data,
    });
    console.log(`Submitted section "${section}" for draft "${draftId}" to cms_submissions.`);
  }
  console.log(`Review and apply in Studio: ${origin}/admin/#drafts`);
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === "-h" || command === "--help" || command === "help") {
    usage();
    return;
  }
  const { flags, positional } = parseFlags(rest);
  switch (command) {
    case "export":
      await cmdExport(positional);
      break;
    case "list-drafts":
      await cmdListDrafts(flags);
      break;
    case "pull-cache":
      await cmdPullCache(positional);
      break;
    case "draft-set":
      await cmdDraftSet(flags);
      break;
    case "submit":
      await cmdSubmit(flags);
      break;
    default:
      die(`Unknown command "${command}". Run with --help for usage.`);
  }
}

await main();
