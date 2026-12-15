import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function SectionPlaceholder({
  description,
  icon: Icon,
  title,
}: {
  description: string;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-3xl items-center justify-center">
      <Card className="w-full max-w-xl rounded-2xl shadow-sm">
        <CardContent className="flex flex-col items-center px-6 py-12 text-center sm:px-10">
          <div className="flex size-14 items-center justify-center rounded-full bg-muted">
            <Icon aria-hidden="true" className="size-6 text-muted-foreground" />
          </div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Administração
          </p>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            {description}
          </p>
          <Button
            className="mt-7"
            nativeButton={false}
            render={<Link href="/admin" />}
            variant="outline"
          >
            <ArrowLeft aria-hidden="true" />
            Voltar à visão geral
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
