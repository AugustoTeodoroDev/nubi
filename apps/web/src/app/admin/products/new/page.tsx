import Link from "next/link";
import { ArrowLeft, BadgePercent, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import NewProductForm from "../components/new-product-form";

export default function NewProductPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="space-y-3">
        <Button
          nativeButton={false}
          render={<Link href="/admin/products" />}
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" />
          Voltar para produtos
        </Button>
        <h1 className="text-3xl font-semibold tracking-tight">Novo produto</h1>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Produto</CardTitle>
          <CardDescription>
            Os campos marcados são necessários para cadastrar o produto.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NewProductForm />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
              <BadgePercent
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Produtos de afiliados</CardTitle>
                <span className="rounded-full border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  Em preparação
                </span>
              </div>
              <CardDescription className="mt-1">
                Reserve este espaço para ofertas de parceiros e futuras
                integrações de afiliados.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 rounded-lg border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <ExternalLink
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              />
              <p className="text-sm leading-6 text-muted-foreground">
                Em breve será possível organizar links de ofertas e conectar
                serviços parceiros por aqui.
              </p>
            </div>
            <span className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border bg-background px-3 text-sm font-medium text-muted-foreground">
              <BadgePercent aria-hidden="true" className="size-4" />
              Integrações futuras
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
