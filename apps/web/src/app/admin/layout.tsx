import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import AdminAccessGuard from "./components/AdminAccessGuard";

export const metadata: Metadata = {
  title: "Nubi | Administração",
  description: "Painel de administração do marketplace Nubi.",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-76px)] w-full flex-1 items-center justify-center bg-muted/30">
          <p className="text-sm text-muted-foreground">
            Carregando administração...
          </p>
        </div>
      }
    >
      <AdminAccessGuard>{children}</AdminAccessGuard>
    </Suspense>
  );
}
