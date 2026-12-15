"use client";

import { useState } from "react";
import { LoaderCircle, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authorizeMelhorEnvio } from "@/lib/api/shipping";

export default function ConnectButton() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function connect() {
    setIsLoading(true);
    setError(null);

    try {
      const { url } = await authorizeMelhorEnvio();

      const authorizationUrl = new URL(url);

      if (
        authorizationUrl.hostname !== "melhorenvio.com.br" &&
        authorizationUrl.hostname !== "sandbox.melhorenvio.com.br"
      ) {
        throw new Error("URL de autorização inválida.");
      }

      window.location.assign(authorizationUrl.toString());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível conectar ao Melhor Envio.",
      );

      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button disabled={isLoading} onClick={connect}>
        {isLoading ? <LoaderCircle className="animate-spin" /> : <Truck />}

        {isLoading ? "Conectando..." : "Conectar"}
      </Button>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
