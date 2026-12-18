/**
 * The kitshn Active Site client, loaded at runtime from the site's own host. Vite never bundles it, so a preview
 * without kitshn (`astro dev`, `astro preview`) builds and runs, and the forms fall back to WhatsApp and email.
 */

export interface Inquiry {
  name: string;
  email: string;
  message: string;
  phone?: string;
  topic?: string;
  groupSize?: string;
  preferredDate?: string;
  page?: string;
  status?: InquiryStatus;
}

export type InquiryStatus = "new" | "replied" | "archived";

export interface KitshnRow<T> {
  id: string;
  data: T;
  revision?: string;
  version: number;
  createdAt: number | string;
  updatedAt?: number | string;
}

export interface KitshnMe {
  signedIn: boolean;
  name?: string | null;
  email?: string | null;
  level?: string | null;
  canView: boolean;
  canUse: boolean;
  canControl: boolean;
}

export interface ListOptions<T> {
  where?: Partial<T>;
  sort?: string;
  dir?: "asc" | "desc";
  limit?: number;
  cursor?: string;
  includeTotal?: boolean;
}

export type WriteCondition = { ifRevision: string } | { ifVersion: number };

export interface KitshnCollection<T> {
  list(options?: ListOptions<T>): Promise<{ rows: KitshnRow<T>[]; cursor?: string | null; total?: number }>;
  get(id: string): Promise<KitshnRow<T>>;
  add(data: T): Promise<KitshnRow<T>>;
  patch(id: string, patch: Partial<T>, condition: WriteCondition): Promise<KitshnRow<T>>;
  subscribe(callback: (message: { type: string }) => void): (() => void) | void;
}

export interface KitshnSdk {
  me(): Promise<KitshnMe>;
  login(returnTo?: string): void;
  logout(): void;
  collection<T>(name: string): KitshnCollection<T>;
}

/** The fields of a failed kitshn call (`KitshnError`). */
export interface KitshnFailure {
  status: number;
  code: string;
  body: unknown;
}

let loading: Promise<KitshnSdk> | null = null;

export function loadKitshn(): Promise<KitshnSdk> {
  if (!loading) {
    const url = "/_kitshn/sdk.js";
    loading = import(/* @vite-ignore */ url).then((module: { default?: KitshnSdk }) => {
      if (!module.default || typeof module.default.collection !== "function") throw new Error("kitshn SDK missing");
      return module.default;
    });
    loading.catch(() => (loading = null));
  }
  return loading;
}

export function isKitshnFailure(error: unknown): error is KitshnFailure {
  return typeof error === "object" && error !== null && typeof (error as { status?: unknown }).status === "number";
}

export function rowCondition(row: KitshnRow<unknown>): WriteCondition {
  return row.revision ? { ifRevision: row.revision } : { ifVersion: row.version };
}
