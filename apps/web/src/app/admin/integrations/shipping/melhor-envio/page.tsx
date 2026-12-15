import Link from "next/link";
import { ArrowLeft, ExternalLink, ShieldCheck, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import StatusCard from "./components/StatusCard";

export default function MelhorEnvio() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-8">
      <Button
        nativeButton={false}
        render={<Link href="/admin/integrations/shipping" />}
        variant="ghost"
      >
        <ArrowLeft aria-hidden="true" />
        Voltar para envios
      </Button>

      <section className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Melhor Envio</h1>

        <p className="text-sm text-muted-foreground">
          Gerencie a autorização e as configurações da integração logística.
        </p>
      </section>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border p-3">
              <Truck aria-hidden="true" className="size-6" />
            </div>

            <div className="space-y-1">
              <CardTitle>Conexão da conta</CardTitle>
              <CardDescription>
                Autorize o Nubi a consultar serviços e calcular fretes.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck aria-hidden="true" className="size-4" />
            Autorização OAuth segura
          </div>

          <StatusCard />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Informações</CardTitle>
          <CardDescription>
            Recursos disponibilizados pela integração.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 text-sm">
          <p>• Cálculo de frete para produtos.</p>
          <p>• Consulta de serviços e transportadoras.</p>
          <p>• Estimativa de preços e prazos.</p>
          <p>• Renovação automática da autorização.</p>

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
            Acessar Melhor Envio
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
