"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import {
  dbCreateCalendarEvent,
  dbCreateMistake,
  dbCreateMock,
  dbCreateNote,
  dbCreateResource,
  dbCreateRoutineBlock,
  dbCreateTopic,
  dbDeleteCalendarEvent,
  dbDeleteChecklistItem,
  dbDeleteMistake,
  dbDeleteMock,
  dbDeleteNote,
  dbDeleteResource,
  dbDeleteRoutineBlock,
  dbDeleteTopic,
  dbImportWorkbook,
  dbUpdateCalendarEvent,
  dbUpdateMistake,
  dbUpdateMock,
  dbUpdateNote,
  dbUpdateResource,
  dbUpdateRoutineBlock,
  dbUpdateSettings,
  dbUpdateTopic,
  dbUpdateWeeklyPlan,
  dbUpsertChecklistItem,
  dbUpsertDailyLog,
  fetchCommandCenterDataset,
} from "@/lib/data-service";
import { todayISO } from "@/lib/utils";
import type { ParsedWorkbookImport } from "@/lib/excel-io";
import type {
  CalendarEvent,
  CommandCenterDataset,
  DailyChecklistItem,
  DailyStudyLog,
  FreeResource,
  MistakeItem,
  MockTest,
  NoteItem,
  ProfileSettings,
  RoutineBlock,
  TopicItem,
  WeeklyPlan,
} from "@/types/cat";

interface CommandCenterContextValue {
  dataset: CommandCenterDataset | null;
  today: string;
  loading: boolean;
  error: string | null;
  mode: "supabase" | "local";
  userEmail: string | null;
  refresh: () => Promise<void>;
  updateSettings: (patch: Partial<ProfileSettings>) => Promise<void>;
  updateWeeklyPlan: (id: string, patch: Partial<WeeklyPlan>, silent?: boolean) => Promise<void>;
  updateTopic: (id: string, patch: Partial<TopicItem>, silent?: boolean) => Promise<void>;
  createTopic: (input: Omit<TopicItem, "id" | "user_id" | "updated_at">) => Promise<void>;
  deleteTopic: (id: string) => Promise<void>;
  createMock: (
    input: Omit<
      MockTest,
      "id" | "user_id" | "total_attempts" | "total_score" | "created_at" | "updated_at"
    >
  ) => Promise<MockTest>;
  updateMock: (id: string, patch: Partial<MockTest>, silent?: boolean) => Promise<void>;
  deleteMock: (id: string) => Promise<void>;
  createMistake: (
    input: Omit<MistakeItem, "id" | "user_id" | "created_at" | "updated_at">
  ) => Promise<void>;
  updateMistake: (id: string, patch: Partial<MistakeItem>, silent?: boolean) => Promise<void>;
  deleteMistake: (id: string) => Promise<void>;
  createResource: (
    input: Omit<FreeResource, "id" | "user_id" | "sort_order">
  ) => Promise<void>;
  updateResource: (id: string, patch: Partial<FreeResource>, silent?: boolean) => Promise<void>;
  deleteResource: (id: string) => Promise<void>;
  upsertDailyLog: (
    input: Omit<DailyStudyLog, "id" | "user_id" | "total_hours">
  ) => Promise<void>;
  upsertChecklistItem: (
    input: Partial<DailyChecklistItem> & { log_date: string; task_title: string }
  ) => Promise<void>;
  deleteChecklistItem: (id: string) => Promise<void>;
  createRoutineBlock: (input: Omit<RoutineBlock, "id" | "user_id">) => Promise<void>;
  updateRoutineBlock: (id: string, patch: Partial<RoutineBlock>) => Promise<void>;
  deleteRoutineBlock: (id: string) => Promise<void>;
  createCalendarEvent: (input: Omit<CalendarEvent, "id" | "user_id">) => Promise<void>;
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => Promise<void>;
  deleteCalendarEvent: (id: string) => Promise<void>;
  createNote: (
    input: Omit<NoteItem, "id" | "user_id" | "created_at" | "updated_at">
  ) => Promise<NoteItem>;
  updateNote: (id: string, patch: Partial<NoteItem>, silent?: boolean) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  importWorkbook: (parsed: ParsedWorkbookImport, sourceName: string) => Promise<number>;
}

const CommandCenterContext = createContext<CommandCenterContextValue | null>(
  null
);

export function CommandCenterProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [dataset, setDataset] = useState<CommandCenterDataset | null>(null);
  const [today, setToday] = useState("2026-12-13");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"supabase" | "local">("local");
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const res = await fetchCommandCenterDataset();
      setToday(todayISO());
      setDataset(res.dataset);
      setMode(res.mode);
      setUserEmail(res.userEmail);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
          ? String((err as { message: unknown }).message)
          : "Failed to load data";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCommandCenterDataset()
      .then((res) => {
        if (!active) return;
        setToday(todayISO());
        setDataset(res.dataset);
        setMode(res.mode);
        setUserEmail(res.userEmail);
      })
      .catch((err) => {
        if (!active) return;
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Failed to load data";
        setError(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const userId = dataset?.settings.user_id ?? "";

  const updateSettings = useCallback(
    async (patch: Partial<ProfileSettings>) => {
      if (!dataset) return;
      const updated = await dbUpdateSettings(userId, patch);
      setDataset((prev) => (prev ? { ...prev, settings: updated } : prev));
      toast.success("Settings saved");
    },
    [dataset, userId]
  );

  const updateWeeklyPlan = useCallback(
    async (id: string, patch: Partial<WeeklyPlan>, silent = false) => {
      const updated = await dbUpdateWeeklyPlan(id, patch);
      setDataset((prev) =>
        prev
          ? {
              ...prev,
              weeklyPlans: prev.weeklyPlans.map((w) =>
                w.id === id ? updated : w
              ),
            }
          : prev
      );
      if (!silent) toast.success("Weekly plan updated");
    },
    []
  );

  const updateTopic = useCallback(
    async (id: string, patch: Partial<TopicItem>, silent = false) => {
      const updated = await dbUpdateTopic(id, patch);
      setDataset((prev) =>
        prev
          ? {
              ...prev,
              topics: prev.topics.map((t) => (t.id === id ? updated : t)),
            }
          : prev
      );
      if (!silent) toast.success("Topic updated");
    },
    []
  );

  const createTopic = useCallback(
    async (input: Omit<TopicItem, "id" | "user_id" | "updated_at">) => {
      const created = await dbCreateTopic(userId, input);
      setDataset((prev) =>
        prev ? { ...prev, topics: [...prev.topics, created] } : prev
      );
      toast.success("Topic added");
    },
    [userId]
  );

  const deleteTopic = useCallback(async (id: string) => {
    await dbDeleteTopic(id);
    setDataset((prev) =>
      prev
        ? { ...prev, topics: prev.topics.filter((t) => t.id !== id) }
        : prev
    );
    toast.success("Topic removed");
  }, []);

  const createMock = useCallback(
    async (
      input: Omit<
        MockTest,
        "id" | "user_id" | "total_attempts" | "total_score" | "created_at" | "updated_at"
      >
    ) => {
      const created = await dbCreateMock(userId, input);
      setDataset((prev) =>
        prev ? { ...prev, mocks: [...prev.mocks, created] } : prev
      );
      toast.success(`Mock #${created.mock_number} logged`);
      return created;
    },
    [userId]
  );

  const updateMock = useCallback(
    async (id: string, patch: Partial<MockTest>, silent = false) => {
      const updated = await dbUpdateMock(id, patch);
      setDataset((prev) =>
        prev
          ? {
              ...prev,
              mocks: prev.mocks.map((m) => (m.id === id ? updated : m)),
            }
          : prev
      );
      if (!silent) toast.success("Mock analysis saved");
    },
    []
  );

  const deleteMock = useCallback(async (id: string) => {
    await dbDeleteMock(id);
    setDataset((prev) =>
      prev ? { ...prev, mocks: prev.mocks.filter((m) => m.id !== id) } : prev
    );
    toast.success("Mock deleted");
  }, []);

  const createMistake = useCallback(
    async (
      input: Omit<MistakeItem, "id" | "user_id" | "created_at" | "updated_at">
    ) => {
      const created = await dbCreateMistake(userId, input);
      setDataset((prev) =>
        prev ? { ...prev, mistakes: [created, ...prev.mistakes] } : prev
      );
      toast.success("Mistake logged (revisit scheduled)");
    },
    [userId]
  );

  const updateMistake = useCallback(
    async (id: string, patch: Partial<MistakeItem>, silent = false) => {
      const updated = await dbUpdateMistake(id, patch);
      setDataset((prev) =>
        prev
          ? {
              ...prev,
              mistakes: prev.mistakes.map((m) => (m.id === id ? updated : m)),
            }
          : prev
      );
      if (!silent) toast.success("Mistake updated");
    },
    []
  );

  const deleteMistake = useCallback(async (id: string) => {
    await dbDeleteMistake(id);
    setDataset((prev) =>
      prev
        ? { ...prev, mistakes: prev.mistakes.filter((m) => m.id !== id) }
        : prev
    );
    toast.success("Mistake removed");
  }, []);

  const createResource = useCallback(
    async (input: Omit<FreeResource, "id" | "user_id" | "sort_order">) => {
      const created = await dbCreateResource(userId, input);
      setDataset((prev) =>
        prev ? { ...prev, resources: [...prev.resources, created] } : prev
      );
      toast.success("Resource added");
    },
    [userId]
  );

  const updateResource = useCallback(
    async (id: string, patch: Partial<FreeResource>, silent = false) => {
      const updated = await dbUpdateResource(id, patch);
      setDataset((prev) =>
        prev
          ? {
              ...prev,
              resources: prev.resources.map((r) => (r.id === id ? updated : r)),
            }
          : prev
      );
      if (!silent) toast.success("Resource updated");
    },
    []
  );

  const deleteResource = useCallback(async (id: string) => {
    await dbDeleteResource(id);
    setDataset((prev) =>
      prev
        ? { ...prev, resources: prev.resources.filter((r) => r.id !== id) }
        : prev
    );
    toast.success("Resource removed");
  }, []);

  const upsertDailyLog = useCallback(
    async (input: Omit<DailyStudyLog, "id" | "user_id" | "total_hours">) => {
      const saved = await dbUpsertDailyLog(userId, input);
      setDataset((prev) => {
        if (!prev) return prev;
        const exists = prev.dailyLogs.some(
          (l) => l.log_date === saved.log_date
        );
        return {
          ...prev,
          dailyLogs: exists
            ? prev.dailyLogs.map((l) =>
                l.log_date === saved.log_date ? saved : l
              )
            : [saved, ...prev.dailyLogs],
        };
      });
      toast.success(`Study log saved for ${saved.log_date}`);
    },
    [userId]
  );

  const upsertChecklistItem = useCallback(
    async (
      input: Partial<DailyChecklistItem> & { log_date: string; task_title: string }
    ) => {
      const saved = await dbUpsertChecklistItem(userId, input);
      setDataset((prev) => {
        if (!prev) return prev;
        const exists = prev.dailyChecklist.some((c) => c.id === saved.id);
        return {
          ...prev,
          dailyChecklist: exists
            ? prev.dailyChecklist.map((c) => (c.id === saved.id ? saved : c))
            : [...prev.dailyChecklist, saved],
        };
      });
    },
    [userId]
  );

  const deleteChecklistItem = useCallback(async (id: string) => {
    await dbDeleteChecklistItem(id);
    setDataset((prev) =>
      prev
        ? {
            ...prev,
            dailyChecklist: prev.dailyChecklist.filter((c) => c.id !== id),
          }
        : prev
    );
  }, []);

  const createRoutineBlock = useCallback(
    async (input: Omit<RoutineBlock, "id" | "user_id">) => {
      const created = await dbCreateRoutineBlock(userId, input);
      setDataset((prev) =>
        prev
          ? { ...prev, routineBlocks: [...prev.routineBlocks, created] }
          : prev
      );
      toast.success("Routine block added");
    },
    [userId]
  );

  const updateRoutineBlock = useCallback(
    async (id: string, patch: Partial<RoutineBlock>) => {
      const updated = await dbUpdateRoutineBlock(id, patch);
      setDataset((prev) =>
        prev
          ? {
              ...prev,
              routineBlocks: prev.routineBlocks.map((b) =>
                b.id === id ? updated : b
              ),
            }
          : prev
      );
    },
    []
  );

  const deleteRoutineBlock = useCallback(async (id: string) => {
    await dbDeleteRoutineBlock(id);
    setDataset((prev) =>
      prev
        ? {
            ...prev,
            routineBlocks: prev.routineBlocks.filter((b) => b.id !== id),
          }
        : prev
    );
    toast.success("Routine block removed");
  }, []);

  const createCalendarEvent = useCallback(
    async (input: Omit<CalendarEvent, "id" | "user_id">) => {
      const created = await dbCreateCalendarEvent(userId, input);
      setDataset((prev) =>
        prev
          ? { ...prev, calendarEvents: [...prev.calendarEvents, created] }
          : prev
      );
      toast.success("Scheduled on calendar");
    },
    [userId]
  );

  const updateCalendarEvent = useCallback(
    async (id: string, patch: Partial<CalendarEvent>) => {
      const updated = await dbUpdateCalendarEvent(id, patch);
      setDataset((prev) =>
        prev
          ? {
              ...prev,
              calendarEvents: prev.calendarEvents.map((e) =>
                e.id === id ? updated : e
              ),
            }
          : prev
      );
    },
    []
  );

  const deleteCalendarEvent = useCallback(async (id: string) => {
    await dbDeleteCalendarEvent(id);
    setDataset((prev) =>
      prev
        ? {
            ...prev,
            calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
          }
        : prev
    );
    toast.success("Calendar item deleted");
  }, []);

  const createNote = useCallback(
    async (
      input: Omit<NoteItem, "id" | "user_id" | "created_at" | "updated_at">
    ) => {
      const created = await dbCreateNote(userId, input);
      setDataset((prev) =>
        prev ? { ...prev, notes: [created, ...prev.notes] } : prev
      );
      toast.success("Note created");
      return created;
    },
    [userId]
  );

  const updateNote = useCallback(
    async (id: string, patch: Partial<NoteItem>, silent = false) => {
      const updated = await dbUpdateNote(id, patch);
      setDataset((prev) =>
        prev
          ? {
              ...prev,
              notes: prev.notes.map((n) => (n.id === id ? updated : n)),
            }
          : prev
      );
      if (!silent) toast.success("Note saved");
    },
    []
  );

  const deleteNote = useCallback(async (id: string) => {
    await dbDeleteNote(id);
    setDataset((prev) =>
      prev ? { ...prev, notes: prev.notes.filter((n) => n.id !== id) } : prev
    );
    toast.success("Note deleted");
  }, []);

  const importWorkbook = useCallback(
    async (parsed: ParsedWorkbookImport, sourceName: string) => {
      const res = await dbImportWorkbook(userId, parsed, sourceName);
      await refresh();
      toast.success(`Imported ${res.importedCount} records from ${sourceName}`);
      return res.importedCount;
    },
    [refresh, userId]
  );

  const value = useMemo<CommandCenterContextValue>(
    () => ({
      dataset,
      today,
      loading,
      error,
      mode,
      userEmail,
      refresh,
      updateSettings,
      updateWeeklyPlan,
      updateTopic,
      createTopic,
      deleteTopic,
      createMock,
      updateMock,
      deleteMock,
      createMistake,
      updateMistake,
      deleteMistake,
      createResource,
      updateResource,
      deleteResource,
      upsertDailyLog,
      upsertChecklistItem,
      deleteChecklistItem,
      createRoutineBlock,
      updateRoutineBlock,
      deleteRoutineBlock,
      createCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      createNote,
      updateNote,
      deleteNote,
      importWorkbook,
    }),
    [
      dataset,
      today,
      loading,
      error,
      mode,
      userEmail,
      refresh,
      updateSettings,
      updateWeeklyPlan,
      updateTopic,
      createTopic,
      deleteTopic,
      createMock,
      updateMock,
      deleteMock,
      createMistake,
      updateMistake,
      deleteMistake,
      createResource,
      updateResource,
      deleteResource,
      upsertDailyLog,
      upsertChecklistItem,
      deleteChecklistItem,
      createRoutineBlock,
      updateRoutineBlock,
      deleteRoutineBlock,
      createCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      createNote,
      updateNote,
      deleteNote,
      importWorkbook,
    ]
  );

  return (
    <CommandCenterContext.Provider value={value}>
      {children}
    </CommandCenterContext.Provider>
  );
}

export function useCommandCenter() {
  const ctx = useContext(CommandCenterContext);
  if (!ctx) {
    throw new Error(
      "useCommandCenter must be used inside CommandCenterProvider"
    );
  }
  return ctx;
}
