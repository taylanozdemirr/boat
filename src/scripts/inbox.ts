/*
 * Demo bridge between the public site and the admin panel.
 * Forms never leave the browser: they are queued in localStorage and the
 * panel (/yonetim) picks them up. In production this is a POST to the API.
 */
export type InboxItem =
  | { kind: 'lead'; at: string; boat: string; source: 'ilan' | 'tur'; name: string; email?: string; phone?: string; subject?: string; msg?: string; date?: string }
  | { kind: 'sub'; at: string; type: string; make: string; year?: number; length?: number; price?: number; city?: string; name: string; phone?: string; msg?: string };

const KEY = 'tp-inbox';

export function pushInbox(item: Omit<InboxItem, 'at'> & { at?: string }) {
  const list: InboxItem[] = JSON.parse(localStorage.getItem(KEY) || '[]');
  list.push({ ...item, at: new Date().toISOString() } as InboxItem);
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function takeInbox(): InboxItem[] {
  const list: InboxItem[] = JSON.parse(localStorage.getItem(KEY) || '[]');
  localStorage.removeItem(KEY);
  return list;
}

export const formData = (f: HTMLFormElement) => Object.fromEntries(new FormData(f)) as Record<string, string>;

/* Admin edits shown on the public pages (price, sold). Read-only here. */
type Live = Record<string, { price: number | null; oldPrice?: number; status: string }>;
export function liveOverrides(): Live {
  try {
    return JSON.parse(localStorage.getItem('tp-live') || '{}');
  } catch {
    return {};
  }
}
