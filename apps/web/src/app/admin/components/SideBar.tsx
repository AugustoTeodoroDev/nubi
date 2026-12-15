import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Settings,
  ShoppingBag,
  Users,
  Workflow,
} from "lucide-react";

export default function SideBar() {
  return (
    <aside className="w-full shrink-0 border-b bg-background p-4 md:min-h-full md:w-60 md:border-r md:border-b-0 md:p-5">
      <nav
        aria-label="Navegação administrativa"
        className="grid grid-cols-2 gap-2 md:flex md:flex-col"
      >
        <Button
          className="w-full justify-start gap-3"
          nativeButton={false}
          render={<Link href="/admin" />}
          variant="outline"
        >
          <LayoutDashboard aria-hidden="true" />
          Visão geral
        </Button>
        <Button
          className="w-full justify-start gap-3"
          nativeButton={false}
          render={<Link href="/admin/sells" />}
          variant="outline"
        >
          <ShoppingBag aria-hidden="true" />
          Vendas
        </Button>
        <Button
          className="w-full justify-start gap-3"
          nativeButton={false}
          render={<Link href="/admin/products" />}
          variant="outline"
        >
          <Package aria-hidden="true" />
          Produtos
        </Button>
        <Button
          className="w-full justify-start gap-3"
          nativeButton={false}
          render={<Link href="/admin/users" />}
          variant="outline"
        >
          <Users aria-hidden="true" />
          Usuários
        </Button>
        <Button
          className="w-full justify-start gap-3"
          nativeButton={false}
          render={<Link href="/admin/integrations" />}
          variant="outline"
        >
          <Workflow aria-hidden="true" />
          Integrações
        </Button>
        <Button
          className="w-full justify-start gap-3"
          nativeButton={false}
          render={<Link href="/admin/configs" />}
          variant="outline"
        >
          <Settings aria-hidden="true" />
          Configurações
        </Button>
      </nav>
    </aside>
  );
}
