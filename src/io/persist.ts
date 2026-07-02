import type { DsaDocument } from "../model/types";

const KEY = "dsa-visual-builder:doc";

export function saveLocal(doc: DsaDocument) {
  try {
    localStorage.setItem(KEY, JSON.stringify(doc));
  } catch {
    /* storage full or unavailable — ignore */
  }
}

export function loadLocal(): DsaDocument | null {
  try {
    const s = localStorage.getItem(KEY);
    return s ? (JSON.parse(s) as DsaDocument) : null;
  } catch {
    return null;
  }
}

export function clearLocal() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Encode a document into a URL-hash fragment (`doc=<base64>`), unicode-safe. */
export function encodeDocToHash(doc: DsaDocument): string {
  const json = JSON.stringify(doc);
  return "doc=" + btoa(unescape(encodeURIComponent(json)));
}

/** Parse a `#doc=<base64>` hash back into a document, or null if absent/invalid. */
export function decodeDocFromHash(hash: string): DsaDocument | null {
  const m = /doc=([^&]+)/.exec(hash);
  if (!m) return null;
  try {
    const json = decodeURIComponent(escape(atob(m[1])));
    const doc = JSON.parse(json) as DsaDocument;
    return doc && Array.isArray(doc.nodes) ? doc : null;
  } catch {
    return null;
  }
}
