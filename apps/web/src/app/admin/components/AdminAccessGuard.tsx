import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUserRole } from "@/lib/api/admin";
import SideBar from "./SideBar";

export default async function AdminAccessGuard({
  children,
}: {
  children: ReactNode;
}) {
  const role = await getCurrentUserRole();

  if (role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div className="flex min-h-[calc(100vh-76px)] w-full flex-1 bg-muted/30 max-md:min-h-[calc(100vh-68px)] max-md:flex-col">
      <SideBar />
      <main className="min-w-0 flex-1 p-6 sm:p-8 lg:p-10">{children}</main>
    </div>
  );
}
