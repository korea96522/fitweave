"use client";

import { DEFAULT_BODY } from "./fit";
import type { BodyProfile, SavedLook } from "./types";

const LOOKS_KEY = "fitweave.looks.v1";
const BODY_KEY = "fitweave.body.v1";
const PHOTO_DB = "fitweave";
const PHOTO_STORE = "assets";

export type StoredPhoto = {
  dataUrl: string;
  fileName: string;
  savedAt: number;
  /** img_… id from our /api/images route; expires after 24 h. */
  imageId?: string;
  uploadedAt?: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PHOTO_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE)) db.createObjectStore(PHOTO_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * The shopper's photo stays on their device: it is written to IndexedDB so a
 * refresh does not force another upload, and only the uploaded image id is
 * reused while it is valid.
 */
export async function savePhoto(photo: StoredPhoto): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, "readwrite");
      tx.objectStore(PHOTO_STORE).put(photo, "photo");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Private mode or a blocked store simply means no persistence this session.
  }
}

export async function loadPhoto(): Promise<StoredPhoto | null> {
  try {
    const db = await openDb();
    const photo = await new Promise<StoredPhoto | null>((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, "readonly");
      const request = tx.objectStore(PHOTO_STORE).get("photo");
      request.onsuccess = () => resolve((request.result as StoredPhoto) ?? null);
      request.onerror = () => reject(request.error);
    });
    db.close();
    return photo;
  } catch {
    return null;
  }
}

export async function clearPhoto(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(PHOTO_STORE, "readwrite");
      tx.objectStore(PHOTO_STORE).delete("photo");
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    // nothing to clear
  }
}

export function imageIdIsFresh(photo: StoredPhoto, maxAgeMs = 23 * 60 * 60 * 1000): boolean {
  if (!photo.imageId || !photo.uploadedAt) return false;
  return Date.now() - photo.uploadedAt < maxAgeMs;
}

export function loadLooks(): SavedLook[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOOKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedLook[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistLooks(looks: SavedLook[]): void {
  try {
    window.localStorage.setItem(LOOKS_KEY, JSON.stringify(looks.slice(0, 24)));
  } catch {
    // Quota exceeded: the in-memory list still works for this session.
  }
}

export function loadBody(): BodyProfile {
  if (typeof window === "undefined") return DEFAULT_BODY;
  try {
    const raw = window.localStorage.getItem(BODY_KEY);
    if (!raw) return DEFAULT_BODY;
    return { ...DEFAULT_BODY, ...(JSON.parse(raw) as Partial<BodyProfile>) };
  } catch {
    return DEFAULT_BODY;
  }
}

export function persistBody(body: BodyProfile): void {
  try {
    window.localStorage.setItem(BODY_KEY, JSON.stringify(body));
  } catch {
    // ignore
  }
}

export function downloadDataUrl(dataUrl: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}
