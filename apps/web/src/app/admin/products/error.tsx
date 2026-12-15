"use client";

import { Button } from "@/components/ui/button";

export default function ProductsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      className="mx-auto w-full max-w-3xl rounded-xl border border-destructive/30 bg-background p-6"
      role="alert"
    >
      <h1 className="text-lg font-semibold">
        Não foi possível carregar produtos
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Verifique se a API está disponível e se o acesso administrativo local
        está configurado. Depois, tente novamente.
      </p>
      <Button className="mt-5" onClick={reset} variant="outline">
        Tentar novamente
      </Button>
    </div>
  );
}
