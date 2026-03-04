import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { initialSlates } from "../data/initialData";
import { createId, type Slate, type Tracker } from "../types/slate";
import { defaultColumns } from "../types/board";

interface SlateContextValue {
  slates: Slate[];
  activeSlateId: string;
  activeSlate: Slate | undefined;
  setActiveSlateId: (id: string) => void;
  addSlate: () => void;
  renameSlate: (slateId: string, name: string) => void;
  deleteSlate: (slateId: string) => void;
  addTracker: (slateId: string) => void;
  renameTracker: (slateId: string, trackerId: string, name: string) => void;
  deleteTracker: (slateId: string, trackerId: string) => void;
  updateTracker: (slateId: string, trackerId: string, updater: (tracker: Tracker) => Tracker) => void;
}

const SlateContext = createContext<SlateContextValue | null>(null);

function makeNewTracker(name: string): Tracker {
  return {
    id: createId("tracker"),
    name,
    rows: [],
    columns: defaultColumns.map((column) => ({ ...column })),
  };
}

export function SlateProvider({ children }: { children: ReactNode }) {
  const [slates, setSlates] = useState<Slate[]>(initialSlates);
  const [activeSlateId, setActiveSlateId] = useState<string>(initialSlates[0]?.id ?? "");

  const activeSlate = useMemo(
    () => slates.find((slate) => slate.id === activeSlateId) ?? slates[0],
    [activeSlateId, slates],
  );

  const addSlate = () => {
    setSlates((prev) => {
      const nextCount = prev.length + 1;
      const nextSlate: Slate = {
        id: createId("slate"),
        name: `New Slate ${nextCount}`,
        trackers: [makeNewTracker("New Tracker")],
      };
      setActiveSlateId(nextSlate.id);
      return [...prev, nextSlate];
    });
  };

  const renameSlate = (slateId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSlates((prev) => prev.map((slate) => (slate.id === slateId ? { ...slate, name: trimmed } : slate)));
  };

  const deleteSlate = (slateId: string) => {
    setSlates((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((slate) => slate.id !== slateId);
      if (!next.some((slate) => slate.id === activeSlateId)) {
        setActiveSlateId(next[0]?.id ?? "");
      }
      return next;
    });
  };

  const addTracker = (slateId: string) => {
    setSlates((prev) =>
      prev.map((slate) => {
        if (slate.id !== slateId) return slate;
        const index = slate.trackers.length + 1;
        return {
          ...slate,
          trackers: [...slate.trackers, makeNewTracker(`New Tracker ${index}`)],
        };
      }),
    );
  };

  const renameTracker = (slateId: string, trackerId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSlates((prev) =>
      prev.map((slate) => {
        if (slate.id !== slateId) return slate;
        return {
          ...slate,
          trackers: slate.trackers.map((tracker) =>
            tracker.id === trackerId
              ? {
                  ...tracker,
                  name: trimmed,
                }
              : tracker,
          ),
        };
      }),
    );
  };

  const deleteTracker = (slateId: string, trackerId: string) => {
    setSlates((prev) =>
      prev.map((slate) => {
        if (slate.id !== slateId) return slate;
        if (slate.trackers.length <= 1) return slate;
        return {
          ...slate,
          trackers: slate.trackers.filter((tracker) => tracker.id !== trackerId),
        };
      }),
    );
  };

  const updateTracker = (slateId: string, trackerId: string, updater: (tracker: Tracker) => Tracker) => {
    setSlates((prev) =>
      prev.map((slate) => {
        if (slate.id !== slateId) return slate;
        return {
          ...slate,
          trackers: slate.trackers.map((tracker) => (tracker.id === trackerId ? updater(tracker) : tracker)),
        };
      }),
    );
  };

  const value = useMemo<SlateContextValue>(
    () => ({
      slates,
      activeSlateId,
      activeSlate,
      setActiveSlateId,
      addSlate,
      renameSlate,
      deleteSlate,
      addTracker,
      renameTracker,
      deleteTracker,
      updateTracker,
    }),
    [activeSlate, activeSlateId, slates],
  );

  return <SlateContext.Provider value={value}>{children}</SlateContext.Provider>;
}

export function useSlateContext() {
  const context = useContext(SlateContext);
  if (!context) throw new Error("useSlateContext must be used within SlateProvider");
  return context;
}
