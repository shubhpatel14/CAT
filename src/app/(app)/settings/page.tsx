"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Save,
  Upload,
} from "lucide-react";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import {
  exportDatasetToExcel,
  parseWorkbookFile,
} from "@/lib/excel-io";
import { formatFullDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function SettingsPage() {
  const { dataset, mode, updateSettings, importWorkbook } = useCommandCenter();

  const [displayName, setDisplayName] = useState(
    () => dataset?.settings.display_name ?? ""
  );
  const [startDate, setStartDate] = useState(
    () => dataset?.settings.prep_start_date ?? ""
  );
  const [examDate, setExamDate] = useState(
    () => dataset?.settings.exam_date ?? ""
  );
  const [targetPct, setTargetPct] = useState(() =>
    dataset ? String(dataset.settings.target_percentile) : "99.5"
  );
  const [importing, setImporting] = useState(false);

  if (!dataset) return null;

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    await updateSettings({
      display_name: displayName.trim() || "CAT 2027 Aspirant",
      prep_start_date: startDate,
      exam_date: examDate,
      target_percentile: Number(targetPct) || 99.5,
    });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseWorkbookFile(buf);
      await importWorkbook(parsed, file.name);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to parse Excel workbook"
      );
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Settings & Data Management
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Configure exam & preparation dates, import/export Excel workbooks, and inspect database connectivity.
        </p>
      </div>

      {/* Exam & Timeline Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Preparation Timeline & Profile</CardTitle>
          <CardDescription>
            Updating your Preparation Start Date automatically shifts all 52 weeks and 5 preparation phase dates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Aspirant Display Name</Label>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Target Percentile</Label>
                <Input
                  type="number"
                  step="0.1"
                  max="100"
                  value={targetPct}
                  onChange={(e) => setTargetPct(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Preparation Start Date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Expected CAT 2027 Exam Date</Label>
                <Input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit">
                <Save className="h-3.5 w-3.5" />
                Save Timeline Settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Excel Workbook Import & Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
            Excel Workbook Import & Export
          </CardTitle>
          <CardDescription>
            Import an updated <code>.xlsx</code> copy of{" "}
            <strong>CAT_2027_Study_Planner by Riyalizations.xlsx</strong> (duplicate entries are skipped automatically) or export your entire database as a 7-sheet Excel workbook.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex">
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleFileUpload}
                disabled={importing}
              />
              <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-accent cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {importing ? "Importing..." : "Import Excel Workbook (.xlsx)"}
              </span>
            </label>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                exportDatasetToExcel(dataset);
                toast.success("Exported CAT_2027_Command_Center_Export.xlsx");
              }}
            >
              <Download className="h-3.5 w-3.5" />
              Export Full Workbook (.xlsx)
            </Button>
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-xs font-medium">Workbook Import History</p>
            {dataset.importHistory.map((h) => (
              <div
                key={h.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  <span className="font-medium">{h.source_name}</span>
                  <Badge variant="outline">{h.records_count} records</Badge>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {formatFullDate(h.imported_at.slice(0, 10))} · Sheets:{" "}
                  {h.sheets_imported.join(", ")}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Database & Supabase Connection Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            Database & Authentication Status
          </CardTitle>
          <CardDescription>
            PostgreSQL schema & Row-Level Security migration is located at{" "}
            <code>supabase/migrations/001_initial_schema.sql</code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <span>Active Persistence Backend:</span>
            <Badge variant={mode === "supabase" ? "success" : "secondary"}>
              {mode === "supabase"
                ? "Supabase PostgreSQL + Supabase Auth (RLS Active)"
                : "Local Persistent Workspace DB (.data/local-db.json)"}
            </Badge>
          </div>
          {mode === "local" && (
            <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1.5 text-muted-foreground">
              <p className="font-medium text-foreground">
                How to switch to Supabase Cloud PostgreSQL (for Vercel deployment):
              </p>
              <ol className="list-decimal list-inside space-y-1">
                <li>
                  Create a free Supabase project and run{" "}
                  <code>supabase/migrations/001_initial_schema.sql</code> in the SQL Editor.
                </li>
                <li>
                  Copy <code>.env.example</code> to <code>.env.local</code> and fill in{" "}
                  <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
                </li>
                <li>
                  Restart the server (or deploy to Vercel with those env vars) and sign up — your 52-week workbook auto-seeds into PostgreSQL with RLS!
                </li>
              </ol>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
