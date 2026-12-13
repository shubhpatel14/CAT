"use client";

import React, { useState } from "react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { addDaysISO } from "@/lib/utils";
import { MISTAKE_CATEGORIES } from "@/lib/workbook-data";
import type {
  MistakeCategory,
  MistakeSectionType,
  NoteCategory,
} from "@/types/cat";
import { toast } from "sonner";

interface QuickAddDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "study" | "mistake" | "note";
}

export function QuickAddDialog({
  open,
  onOpenChange,
  defaultTab = "study",
}: QuickAddDialogProps) {
  const { today, upsertDailyLog, createMistake, createNote } = useCommandCenter();
  const [saving, setSaving] = useState(false);

  // Study state
  const [logDate, setLogDate] = useState(today);
  const [quantHrs, setQuantHrs] = useState("1.5");
  const [varcHrs, setVarcHrs] = useState("1");
  const [dilrHrs, setDilrHrs] = useState("1");
  const [readingHrs, setReadingHrs] = useState("0.5");
  const [revisionHrs, setRevisionHrs] = useState("0.5");
  const [studyNotes, setStudyNotes] = useState("");

  // Mistake state
  const [mDate, setMDate] = useState(today);
  const [mSource, setMSource] = useState("PYQ");
  const [mSection, setMSection] = useState<MistakeSectionType>("QA");
  const [mTopic, setMTopic] = useState("");
  const [mRef, setMRef] = useState("");
  const [mType, setMType] = useState<MistakeCategory>("Concept gap");
  const [mWrong, setMWrong] = useState("");
  const [mRule, setMRule] = useState("");

  // Note state
  const [nTitle, setNTitle] = useState("");
  const [nCategory, setNCategory] = useState<NoteCategory>("Quant Formulas");
  const [nContent, setNContent] = useState("");

  async function handleSaveStudy(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertDailyLog({
        log_date: logDate,
        quant_hours: Number(quantHrs) || 0,
        varc_hours: Number(varcHrs) || 0,
        dilr_hours: Number(dilrHrs) || 0,
        reading_hours: Number(readingHrs) || 0,
        revision_hours: Number(revisionHrs) || 0,
        mock_hours: 0,
        notes: studyNotes,
      });
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save log");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveMistake(e: React.FormEvent) {
    e.preventDefault();
    if (!mTopic.trim()) {
      toast.error("Please enter a topic");
      return;
    }
    setSaving(true);
    try {
      await createMistake({
        mistake_date: mDate,
        source: mSource || "Practice",
        section: mSection,
        topic: mTopic.trim(),
        question_ref: mRef.trim(),
        mistake_type: mType,
        what_went_wrong: mWrong.trim(),
        rule_for_next_time: mRule.trim(),
        revisit_date: addDaysISO(mDate, 7),
        resolved: false,
        repeat_count: 1,
        reattempt_count: 0,
        is_example: false,
        mock_test_id: null,
      });
      setMTopic("");
      setMRef("");
      setMWrong("");
      setMRule("");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to log mistake");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!nTitle.trim()) {
      toast.error("Please enter a note title");
      return;
    }
    setSaving(true);
    try {
      await createNote({
        title: nTitle.trim(),
        category: nCategory,
        content: nContent,
        is_pinned: false,
      });
      setNTitle("");
      setNContent("");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save note");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Quick Add</DialogTitle>
          <DialogDescription>
            Log study hours, record a mistake, or jot down a CAT insight.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue={defaultTab}>
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="study">Study Log</TabsTrigger>
            <TabsTrigger value="mistake">Mistake</TabsTrigger>
            <TabsTrigger value="note">Note</TabsTrigger>
          </TabsList>

          <TabsContent value="study">
            <form onSubmit={handleSaveStudy} className="space-y-3">
              <div className="space-y-1">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label>Quant (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={quantHrs}
                    onChange={(e) => setQuantHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>VARC (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={varcHrs}
                    onChange={(e) => setVarcHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>DILR (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={dilrHrs}
                    onChange={(e) => setDilrHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Reading (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={readingHrs}
                    onChange={(e) => setReadingHrs(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Revision (hrs)</Label>
                  <Input
                    type="number"
                    step="0.25"
                    min="0"
                    value={revisionHrs}
                    onChange={(e) => setRevisionHrs(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Session Notes</Label>
                <Textarea
                  placeholder="What did you cover today?"
                  value={studyNotes}
                  onChange={(e) => setStudyNotes(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  Save Study Log
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="mistake">
            <form onSubmit={handleSaveMistake} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={mDate}
                    onChange={(e) => setMDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Section</Label>
                  <Select
                    value={mSection}
                    onChange={(e) =>
                      setMSection(e.target.value as MistakeSectionType)
                    }
                  >
                    <option value="QA">QA</option>
                    <option value="VARC">VARC</option>
                    <option value="DILR">DILR</option>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label>Source</Label>
                  <Input
                    placeholder="SIMCAT 1 / PYQ / Book"
                    value={mSource}
                    onChange={(e) => setMSource(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Topic</Label>
                  <Input
                    required
                    placeholder="e.g. Remainders"
                    value={mTopic}
                    onChange={(e) => setMTopic(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label>Question Ref</Label>
                  <Input
                    placeholder="e.g. Q 18 / RC 2"
                    value={mRef}
                    onChange={(e) => setMRef(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Mistake Type</Label>
                  <Select
                    value={mType}
                    onChange={(e) =>
                      setMType(e.target.value as MistakeCategory)
                    }
                  >
                    {MISTAKE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>What went wrong?</Label>
                <Textarea
                  placeholder="Describe the error..."
                  value={mWrong}
                  onChange={(e) => setMWrong(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Rule for next time</Label>
                <Input
                  placeholder="Concrete rule to prevent repeat..."
                  value={mRule}
                  onChange={(e) => setMRule(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  Log Mistake (+7d Revisit)
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="note">
            <form onSubmit={handleSaveNote} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label>Title</Label>
                  <Input
                    required
                    placeholder="e.g. Euler Totient Shortcuts"
                    value={nTitle}
                    onChange={(e) => setNTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Select
                    value={nCategory}
                    onChange={(e) =>
                      setNCategory(e.target.value as NoteCategory)
                    }
                  >
                    <option value="Quant Formulas">Quant Formulas</option>
                    <option value="Shortcut Methods">Shortcut Methods</option>
                    <option value="VARC Learnings">VARC Learnings</option>
                    <option value="DILR Approaches">DILR Approaches</option>
                    <option value="Mock Analysis">Mock Analysis</option>
                    <option value="General">General</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Content</Label>
                <Textarea
                  className="min-h-[120px]"
                  placeholder="Write formulas, approaches, or reflections..."
                  value={nContent}
                  onChange={(e) => setNContent(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  Save Note
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
