"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { GARMENTS } from "@/lib/garments";
import { DEFAULT_BODY } from "@/lib/fit";
import { buildOutfits } from "@/lib/stylist";
import {
  contentKey,
  garmentFile,
  getHealth,
  runStep,
  StepFailure,
  uploadPhoto,
} from "@/lib/client";
import {
  imageIdIsFresh,
  loadBody,
  loadLooks,
  loadPhoto,
  persistBody,
  persistLooks,
  savePhoto,
  clearPhoto,
  type StoredPhoto,
} from "@/lib/storage";
import type {
  ApiMode,
  Category,
  Garment,
  Outfit,
  RunState,
  SavedLook,
  StylingBrief,
} from "@/lib/types";

export type Selection = Partial<Record<Category, string>>;

const ORDER: Category[] = ["top", "bottom", "outer"];
const MAX_BYTES = 4 * 1024 * 1024;

type StudioContextValue = {
  ready: boolean;
  mode: ApiMode | null;
  photo: StoredPhoto | null;
  photoBusy: boolean;
  consent: boolean;
  brief: StylingBrief;
  body: ReturnType<typeof loadBody>;
  selection: Selection;
  selectedItems: Garment[];
  suggestions: Outfit[];
  run: RunState;
  looks: SavedLook[];
  error: string | null;
  choosePhoto: (file: File) => Promise<void>;
  removePhoto: () => Promise<void>;
  setConsent: (value: boolean) => void;
  setBrief: (patch: Partial<StylingBrief>) => void;
  setBody: (patch: Partial<ReturnType<typeof loadBody>>) => void;
  applyOutfit: (outfit: Outfit) => void;
  pick: (garmentId: string) => void;
  clearSlot: (category: Category) => void;
  clearAll: () => void;
  start: () => Promise<void>;
  cancel: () => void;
  reset: () => void;
  saveLook: (name: string) => void;
  deleteLook: (id: string) => void;
  openLook: (look: SavedLook) => void;
  refreshMode: () => Promise<void>;
};

const StudioContext = createContext<StudioContextValue | null>(null);

const EMPTY_RUN: RunState = { stage: "idle", frames: [], activeStep: -1 };

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<ApiMode | null>(null);
  const [photo, setPhoto] = useState<StoredPhoto | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [brief, setBriefState] = useState<StylingBrief>({
    occasion: "office",
    temperature: 6,
    style: "classic",
  });
  const [body, setBodyState] = useState(() => DEFAULT_BODY);
  const [selection, setSelection] = useState<Selection>({
    top: "sweater-ivory",
    bottom: "trousers-charcoal",
    outer: "coat-camel",
  });
  const [run, setRun] = useState<RunState>(EMPTY_RUN);
  const [looks, setLooks] = useState<SavedLook[]>([]);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const running = useRef(false);
  const garmentIds = useRef<Map<string, { id: string; at: number }>>(new Map());

  const refreshMode = useCallback(async () => {
    try {
      setMode(await getHealth());
    } catch {
      setMode(null);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedPhoto, storedLooks, storedBody] = await Promise.all([
        loadPhoto(),
        Promise.resolve(loadLooks()),
        Promise.resolve(loadBody()),
      ]);
      if (cancelled) return;
      setPhoto(storedPhoto);
      setLooks(storedLooks);
      setBodyState(storedBody);
      setReady(true);
      void refreshMode();
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshMode]);

  const selectedItems = useMemo(() => {
    return ORDER.map((category) => {
      const id = selection[category];
      return GARMENTS.find((g) => g.id === id) ?? null;
    }).filter((g): g is Garment => Boolean(g));
  }, [selection]);

  const suggestions = useMemo(() => buildOutfits(GARMENTS, brief, 3), [brief]);

  const choosePhoto = useCallback(async (file: File) => {
    setError(null);
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Use a JPEG or PNG photo — that is what the try-on API accepts.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That photo is over 4 MB. Try a smaller export or a screenshot of it.");
      return;
    }
    setPhotoBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const stored: StoredPhoto = { dataUrl, fileName: file.name, savedAt: Date.now() };
      setPhoto(stored);
      await savePhoto(stored);
      setConsent(false);
      setRun(EMPTY_RUN);
    } catch {
      setError("That photo could not be read. Try another file.");
    } finally {
      setPhotoBusy(false);
    }
  }, []);

  const removePhoto = useCallback(async () => {
    setPhoto(null);
    setConsent(false);
    setRun(EMPTY_RUN);
    await clearPhoto();
  }, []);

  const setBrief = useCallback((patch: Partial<StylingBrief>) => {
    setBriefState((current) => ({ ...current, ...patch }));
  }, []);

  const setBody = useCallback((patch: Partial<ReturnType<typeof loadBody>>) => {
    setBodyState((current) => {
      const next = { ...current, ...patch };
      persistBody(next);
      return next;
    });
  }, []);

  const applyOutfit = useCallback((outfit: Outfit) => {
    const next: Selection = {};
    for (const item of outfit.items) next[item.category] = item.id;
    setSelection(next);
    setError(null);
  }, []);

  const pick = useCallback((garmentId: string) => {
    const garment = GARMENTS.find((g) => g.id === garmentId);
    if (!garment) return;
    setSelection((current) => {
      // One garment per slot: choosing another of the same category replaces it.
      return { ...current, [garment.category]: garment.id };
    });
    setError(null);
  }, []);

  const clearSlot = useCallback((category: Category) => {
    setSelection((current) => ({ ...current, [category]: undefined }));
  }, []);

  const clearAll = useCallback(() => setSelection({}), []);

  const cancel = useCallback(() => {
    abort.current?.abort();
    running.current = false;
    setRun((current) =>
      current.stage === "composing" || current.stage === "preparing"
        ? { ...current, stage: "cancelled", finishedAt: Date.now(), activeStep: -1 }
        : current,
    );
  }, []);

  const reset = useCallback(() => setRun(EMPTY_RUN), []);

  const start = useCallback(async () => {
    if (running.current) return;
    if (!photo) {
      setError("Add a full-length photo first — that is who the outfit goes on.");
      return;
    }
    if (!consent) {
      setError("Confirm the photo is of you (or someone who agreed) before running a try-on.");
      return;
    }
    const items = ORDER.map((category) => {
      const id = selection[category];
      return id ? GARMENTS.find((g) => g.id === id) ?? null : null;
    }).filter((g): g is Garment => Boolean(g));

    if (items.length === 0) {
      setError("Pick at least one piece to try on.");
      return;
    }

    setError(null);
    running.current = true;
    const controller = new AbortController();
    abort.current = controller;
    const startedAt = Date.now();
    setRun({ stage: "preparing", frames: [], activeStep: -1, startedAt });

    try {
      // 1. Make sure the shopper photo has a live image id (24 h lifetime).
      let currentPhoto = photo;
      if (!imageIdIsFresh(currentPhoto)) {
        const blob = await (await fetch(currentPhoto.dataUrl)).blob();
        const file = new File([blob], currentPhoto.fileName || "photo.jpg", {
          type: blob.type || "image/jpeg",
        });
        const uploaded = await uploadPhoto(file);
        currentPhoto = { ...currentPhoto, imageId: uploaded.id, uploadedAt: Date.now() };
        setPhoto(currentPhoto);
        await savePhoto(currentPhoto);
      }

      // 2. Upload the garment shots once per session (uploads are free).
      const garmentIdsForRun: Record<string, string> = {};
      for (const item of items) {
        const cached = garmentIds.current.get(item.id);
        if (cached && Date.now() - cached.at < 23 * 60 * 60 * 1000) {
          garmentIdsForRun[item.id] = cached.id;
          continue;
        }
        const uploaded = await uploadPhoto(await garmentFile(item));
        garmentIds.current.set(item.id, { id: uploaded.id, at: Date.now() });
        garmentIdsForRun[item.id] = uploaded.id;
      }

      if (controller.signal.aborted) throw new DOMException("cancelled", "AbortError");

      // 3. Weave the look: each result becomes the person image of the next step.
      const frames: RunState["frames"] = [];
      setRun({ stage: "composing", frames: [], activeStep: 0, startedAt });

      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        const previous = frames[frames.length - 1];
        const person = previous
          ? { imageUrl: previous.imageUrl }
          : { imageId: currentPhoto.imageId };

        const key = await contentKey([
          "fitweave_v1",
          currentPhoto.imageId ?? currentPhoto.savedAt,
          item.id,
          index,
          bothSides(selection),
        ]);

        const stepStarted = Date.now();
        const result = await runStep({
          person,
          garmentImageId: garmentIdsForRun[item.id],
          title: item.name,
          idempotencyKey: key,
          step: index,
          signal: controller.signal,
        });

        const frame = {
          step: index,
          garmentId: item.id,
          garmentName: item.name,
          imageUrl: result.resultUrl ?? item.image,
          simulated: result.simulated,
          credits: result.credits,
          latencyMs: result.latencyMs || Date.now() - stepStarted,
          tryOnId: result.id,
        };
        frames.push(frame);
        setRun({
          stage: "composing",
          frames: [...frames],
          activeStep: index + 1,
          startedAt,
        });
      }

      setRun({ stage: "done", frames, activeStep: -1, startedAt, finishedAt: Date.now() });
      void refreshMode();
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        setRun((current) => ({
          ...current,
          stage: "cancelled",
          activeStep: -1,
          finishedAt: Date.now(),
        }));
      } else if (caught instanceof StepFailure) {
        setRun((current) => ({
          ...current,
          stage: "failed",
          activeStep: -1,
          error: caught.message,
          errorCode: caught.code,
          finishedAt: Date.now(),
        }));
      } else {
        setRun((current) => ({
          ...current,
          stage: "failed",
          activeStep: -1,
          error: "The studio lost the connection to the try-on service.",
          errorCode: "NETWORK_ERROR",
          finishedAt: Date.now(),
        }));
      }
    } finally {
      running.current = false;
      abort.current = null;
    }
  }, [photo, consent, selection, refreshMode]);

  const saveLook = useCallback(
    (name: string) => {
      if (!run.frames.length) return;
      const look: SavedLook = {
        id: `look_${Date.now().toString(36)}`,
        name: name.trim() || `${brief.occasion} · ${itemsLabel(selection)}`,
        createdAt: Date.now(),
        brief,
        items: selectedItems,
        frames: run.frames,
        simulated: run.frames.some((frame) => frame.simulated),
      };
      setLooks((current) => {
        const next = [look, ...current].slice(0, 24);
        persistLooks(next);
        return next;
      });
    },
    [run.frames, brief, selectedItems, selection],
  );

  const deleteLook = useCallback((id: string) => {
    setLooks((current) => {
      const next = current.filter((look) => look.id !== id);
      persistLooks(next);
      return next;
    });
  }, []);

  /** Bring a saved look back into the studio: same brief, same pieces, same frames. */
  const openLook = useCallback((look: SavedLook) => {
    setBriefState(look.brief);
    const next: Selection = {};
    for (const item of look.items) next[item.category] = item.id;
    setSelection(next);
    setRun({
      stage: "done",
      frames: look.frames,
      activeStep: -1,
      startedAt: look.createdAt,
      finishedAt: look.createdAt,
    });
    setError(null);
  }, []);

  const value: StudioContextValue = {
    ready,
    mode,
    photo,
    photoBusy,
    consent,
    brief,
    body,
    selection,
    selectedItems,
    suggestions,
    run,
    looks,
    error,
    choosePhoto,
    removePhoto,
    setConsent,
    setBrief,
    setBody,
    applyOutfit,
    pick,
    clearSlot,
    clearAll,
    start,
    cancel,
    reset,
    saveLook,
    deleteLook,
    openLook,
    refreshMode,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

function bothSides(selection: Selection): string {
  return ORDER.map((category) => selection[category] ?? "-").join("_");
}

function itemsLabel(selection: Selection): string {
  return ORDER.map((category) => selection[category] ?? "")
    .filter(Boolean)
    .join(" + ");
}

export function useStudio(): StudioContextValue {
  const context = useContext(StudioContext);
  if (!context) throw new Error("useStudio must be used inside StudioProvider");
  return context;
}
