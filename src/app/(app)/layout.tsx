import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { CommandCenterProvider } from "@/components/providers/command-center-provider";

export default function CommandCenterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs text-muted-foreground">
          Loading CAT 2027 Command Center...
        </div>
      }
    >
      <CommandCenterProvider>
        <AppShell>{children}</AppShell>
      </CommandCenterProvider>
    </Suspense>
  );
}
