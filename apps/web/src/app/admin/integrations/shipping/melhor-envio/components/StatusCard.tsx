
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  authorizeMelhorEnvio,
  getMelhorEnvioStatus,
  type MelhorEnvioStatus,
} from "@/lib/api/shipping";

export default function StatusCard() {
  const [status, setStatus] = useState<MelhorEnvioStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getMelhorEnvioStatus();
      setStatus(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível consultar a integração.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadStatus, 0);
    return () => clearTimeout(timer);
  }, [loadStatus]);

  async function connect() {
    setConnecting(true);
    setError(null);

    try {
      const { url } = await authorizeMelhorEnvio();
      window.location.assign(url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível iniciar a conexão.",
      );
      setConnecting(false);
    }
  }

  const connected = status?.connected === true;

  return (
    <Card>
      <CardContent className="space-y-5 p-4">
        {/* Status */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted">
              <Truck className="size-5" />
            </div>

            <div>
              <p className="font-medium">Melhor Envio</p>
              <p className="text-sm text-muted-foreground">
                {loading
                  ? "Consultando integração..."
                  : connected
                    ? "Conta autorizada"
                    : "Conta não conectada"}
              </p>
            </div>
          </div>

          {!loading && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                connected
                  ? "bg-green-500/10 text-green-600"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  connected ? "bg-green-500" : "bg-muted-foreground"
                }`}
              />

              {connected ? "Conectado" : "Desconectado"}
            </span>
          )}
        </div>

        {/* Estado */}
        {loading ? (
          <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" />
            Carregando status...
          </div>
        ) : (
          <div className="rounded-xl border p-5">
            <div className="flex items-start gap-3">
              {connected ? (
                <CheckCircle2 className="mt-0.5 size-5 text-green-600" />
              ) : (
                <AlertCircle className="mt-0.5 size-5 text-amber-500" />
              )}

              <div className="flex-1 space-y-2">
                <h3 className="font-semibold">
                  {connected
                    ? "Integração ativa"
                    : "Conecte sua conta"}
                </h3>

                <p className="text-sm leading-6 text-muted-foreground">
                  {connected
                    ? "Sua conta está autorizada. A integração pode ser utilizada para consultar cotações de frete."
                    : "Autorize o Melhor Envio para habilitar o cálculo de fretes e utilizar os serviços disponíveis na sua conta."}
                </p>

                {connected && status?.expiresAt && (
                  <p className="text-xs text-muted-foreground">
                    Expiração do acesso:{" "}
                    {new Date(status.expiresAt).toLocaleString("pt-BR")}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={connect} disabled={connecting}>
                {connecting ? (
                  <LoaderCircle className="animate-spin" />
                ) : connected ? (
                  <RefreshCw />
                ) : (
                  <Truck />
                )}

                {connecting
                  ? "Conectando..."
                  : connected
                    ? "Reconectar conta"
                    : "Conectar Melhor Envio"}
              </Button>

              <Button
                variant="outline"
                onClick={() => void loadStatus()}
                disabled={loading || connecting}
              >
                <RefreshCw />
                Atualizar status
              </Button>
            </div>
          </div>
        )}

        {/* Segurança */}
        <div className="flex gap-3 rounded-lg bg-muted/50 p-4">
          <ShieldCheck className="size-5 shrink-0 text-muted-foreground" />

          <p className="text-xs leading-5 text-muted-foreground">
            A autorização é realizada diretamente pelo Melhor Envio.
            Os tokens são armazenados na API e não são expostos ao navegador.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
