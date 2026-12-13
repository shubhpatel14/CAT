"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Pin, Plus, Save, Search, Trash2 } from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import type { NoteCategory, NoteItem } from "@/types/cat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const NOTE_CATEGORIES: NoteCategory[] = [
  "Quant Formulas",
  "Shortcut Methods",
  "VARC Learnings",
  "DILR Approaches",
  "Mock Analysis",
  "General",
];

function NotesContent() {
  const { dataset, createNote, updateNote, deleteNote } = useCommandCenter();
  const searchParams = useSearchParams();

  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    searchParams.get("id")
  );

  const initialNote = dataset?.notes.find((n) => n.id === selectedId) ?? null;
  const [title, setTitle] = useState(initialNote?.title ?? "");
  const [category, setCategory] = useState<NoteCategory>(
    initialNote?.category ?? "Quant Formulas"
  );
  const [content, setContent] = useState(initialNote?.content ?? "");
  const [deleteTarget, setDeleteTarget] = useState<NoteItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filteredNotes = useMemo(() => {
    if (!dataset) return [];
    const q = search.trim().toLowerCase();
    return dataset.notes
      .slice()
      .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
      .filter((n) => {
        if (categoryFilter !== "All" && n.category !== categoryFilter)
          return false;
        if (q) {
          const hay = `${n.title} ${n.content} ${n.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [dataset, categoryFilter, search]);

  const selectedNote = useMemo(
    () => dataset?.notes.find((n) => n.id === selectedId) ?? null,
    [dataset, selectedId]
  );

  function selectNote(n: NoteItem) {
    setSelectedId(n.id);
    setTitle(n.title);
    setCategory(n.category);
    setContent(n.content);
  }

  if (!dataset) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (selectedNote) {
      await updateNote(selectedNote.id, {
        title: title.trim(),
        category,
        content,
      });
    } else {
      const created = await createNote({
        title: title.trim(),
        category,
        content,
        is_pinned: false,
      });
      setSelectedId(created.id);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Personal Notes & Formula Vault
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Maintain Quant formulas, shortcut methods, VARC learnings, DILR frameworks, and mock notes.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setSelectedId(null);
            setTitle("");
            setCategory("Quant Formulas");
            setContent("");
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          New Note
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search notes..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-52"
        >
          <option value="All">All Categories</option>
          {NOTE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Notes List */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle>Notes ({filteredNotes.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[540px] overflow-y-auto">
            {filteredNotes.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">
                No notes yet. Create your first formula sheet or shortcut note on the right.
              </p>
            ) : (
              filteredNotes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => selectNote(n)}
                  className={cn(
                    "w-full rounded-lg border border-border p-3 text-left transition-colors hover:bg-accent/50 cursor-pointer",
                    selectedId === n.id && "border-primary bg-primary/5"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">
                      {n.title}
                    </span>
                    {n.is_pinned && (
                      <Pin className="h-3 w-3 text-primary shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-[10px]">
                      {n.category}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground truncate mt-1">
                    {n.content || "Empty note"}
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Note Editor */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="text-base">
              {selectedNote ? "Edit Note" : "Create Note"}
            </CardTitle>
            {selectedNote && (
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant={selectedNote.is_pinned ? "default" : "outline"}
                  className="h-8 text-xs"
                  onClick={() =>
                    void updateNote(selectedNote.id, {
                      is_pinned: !selectedNote.is_pinned,
                    })
                  }
                >
                  <Pin className="h-3.5 w-3.5" />
                  {selectedNote.is_pinned ? "Pinned" : "Pin"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-xs text-destructive"
                  onClick={() => setDeleteTarget(selectedNote)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <Label>Title</Label>
                  <Input
                    required
                    placeholder="e.g. Geometry Triangle Centres & Formulas"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as NoteCategory)
                    }
                  >
                    {NOTE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Content</Label>
                <Textarea
                  className="min-h-[340px] font-mono text-xs leading-relaxed"
                  placeholder="Write formulas, tricks, RC mental models, DILR set patterns..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit">
                  <Save className="h-3.5 w-3.5" />
                  {selectedNote ? "Save Changes" : "Save New Note"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title={`Delete note "${deleteTarget?.title}"?`}
        loading={deleting}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await deleteNote(deleteTarget.id);
            if (selectedId === deleteTarget.id) setSelectedId(null);
            setDeleteTarget(null);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense fallback={<div className="text-xs text-muted-foreground">Loading notes...</div>}>
      <NotesContent />
    </Suspense>
  );
}
