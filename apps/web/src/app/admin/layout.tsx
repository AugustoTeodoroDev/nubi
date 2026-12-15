import type { Metadata } from "next";
import type { ReactNode } from "react";
import SideBar from "./components/SideBar";

export const metadata: Metadata = {
  title: "Nubi | Administração",
  description: "Painel de administração do marketplace Nubi.",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-76px)] w-full flex-1 bg-muted/30 max-md:min-h-[calc(100vh-68px)] max-md:flex-col">
      <SideBar />
      <main className="min-w-0 flex-1 p-6 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
