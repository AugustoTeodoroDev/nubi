import { ArrowLeft, ExternalLink, Settings2, Truck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Shipping() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-8">
      <Button
        nativeButton={false}
        render={<Link href="/admin/integrations" />}
        variant="ghost"
      >
        <ArrowLeft aria-hidden="true" />
        Integrações
      </Button>

      <section className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Envios</h1>

        <p className="text-sm text-muted-foreground">
          Gerencie transportadoras e serviços de envio do Nubi.
        </p>
      </section>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border p-3">
              <Truck aria-hidden="true" className="size-6" />
            </div>

            <div className="space-y-1">
              <CardTitle>Melhor Envio</CardTitle>
              <CardDescription>
                Cotações, transportadoras e integração logística.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-wrap gap-3">
          <Button
            variant={"outline"}
            nativeButton={false}
            render={<Link href="/admin/integrations/shipping/melhor-envio" />}
          >
            <Settings2 aria-hidden="true" />
            Gerenciar integração
          </Button>

          <Button
            nativeButton={false}
            render={
              <a
                href="https://melhorenvio.com.br"
                target="_blank"
                rel="noopener noreferrer"
              />
            }
            variant="outline"
          >
            <ExternalLink aria-hidden="true" />
            Melhor Envio
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
