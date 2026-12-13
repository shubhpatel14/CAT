"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ExternalLink,
  Plus,
  PlayCircle,
  Search,
  Trash2,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { SOURCE_VIDEO_URL } from "@/lib/workbook-data";
import type { FreeResource, ResourceStatus } from "@/types/cat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const SECTIONS = [
  "All",
  "Quant",
  "DILR",
  "VARC",
  "Reading",
  "PYQs",
  "Mocks",
  "Community",
];

function ResourcesContent() {
  const { dataset, createResource, updateResource, deleteResource } =
    useCommandCenter();
  const searchParams = useSearchParams();

  const [sectionFilter, setSectionFilter] = useState(() => {
    const s = searchParams.get("section");
    return s && SECTIONS.includes(s) ? s : "All";
  });
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FreeResource | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [newSection, setNewSection] = useState("Quant");
  const [newName, setNewName] = useState("");
  const [newUsage, setNewUsage] = useState("");
  const [newUrl, setNewUrl] = useState("");

  const filtered = useMemo(() => {
    if (!dataset) return [];
    const q = search.trim().toLowerCase();
    return dataset.resources.filter((r) => {
      if (sectionFilter !== "All" && r.section !== sectionFilter) return false;
      if (q) {
        const hay = `${r.resource_name} ${r.recommended_usage} ${r.section} ${r.personal_notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dataset, sectionFilter, search]);

  if (!dataset) return null;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newUrl.trim()) {
      toast.error("Resource name and URL are required");
      return;
    }
    await createResource({
      section: newSection,
      resource_name: newName.trim(),
      recommended_usage: newUsage.trim() || "Personal resource",
      url: newUrl.trim(),
      status: "Not Started",
      personal_notes: "",
      is_default: false,
    });
    setNewName("");
    setNewUsage("");
    setNewUrl("");
    setAddOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Free Resources Library
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Pick ONE main source per section and finish it. All original workbook links preserved verbatim.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={SOURCE_VIDEO_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button variant="outline" size="sm">
              <PlayCircle className="h-3.5 w-3.5" />
              Watch Source Video
            </Button>
          </a>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Resource
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search playlists, PYQ sites, reading lists..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SECTIONS.map((sec) => (
            <Button
              key={sec}
              size="sm"
              variant={sectionFilter === sec ? "default" : "outline"}
              className="h-8 text-xs"
              onClick={() => setSectionFilter(sec)}
            >
              {sec}
            </Button>
          ))}
        </div>
      </div>

      {/* Resource Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((r) => (
          <Card key={r.id} className="flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <Badge variant="outline">{r.section}</Badge>
                  <CardTitle className="text-base pt-1">
                    {r.resource_name}
                  </CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                  onClick={() => setDeleteTarget(r)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <CardDescription>{r.recommended_usage}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Select
                  value={r.status}
                  onChange={(e) =>
                    void updateResource(r.id, {
                      status: e.target.value as ResourceStatus,
                    })
                  }
                  className="h-8 text-xs flex-1"
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </Select>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="sm" variant="outline" className="h-8 text-xs">
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
              </div>
              <Textarea
                placeholder="Personal notes on this resource..."
                className="min-h-[60px] text-xs"
                defaultValue={r.personal_notes}
                onBlur={(e) => {
                  if (e.target.value !== r.personal_notes) {
                    void updateResource(
                      r.id,
                      { personal_notes: e.target.value },
                      true
                    );
                  }
                }}
              />
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Custom Resource</DialogTitle>
            <DialogDescription>
              Add a book, YouTube playlist, article list, or test portal.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="space-y-1">
              <Label>Section</Label>
              <Select
                value={newSection}
                onChange={(e) => setNewSection(e.target.value)}
              >
                {SECTIONS.filter((s) => s !== "All").map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Resource Name</Label>
              <Input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Arun Sharma LOD 2"
              />
            </div>
            <div className="space-y-1">
              <Label>Recommended Usage</Label>
              <Input
                value={newUsage}
                onChange={(e) => setNewUsage(e.target.value)}
                placeholder="When and how to use it"
              />
            </div>
            <div className="space-y-1">
              <Label>URL</Label>
              <Input
                type="url"
                required
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Add Resource</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => {
          if (!o) setDeleteTarget(null);
        }}
        title={`Delete resource "${deleteTarget?.resource_name}"?`}
        loading={deleting}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setDeleting(true);
          try {
            await deleteResource(deleteTarget.id);
            setDeleteTarget(null);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}

export default function ResourcesPage() {
  return (
    <Suspense fallback={<div className="text-xs text-muted-foreground">Loading resources...</div>}>
      <ResourcesContent />
    </Suspense>
  );
}
