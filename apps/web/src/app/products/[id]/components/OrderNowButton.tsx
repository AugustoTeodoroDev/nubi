"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createOrder } from "@/lib/api/orders";

type Props = {
  productId: string;
  stock: number;
};

export default function OrderNowButton({ productId, stock }: Props) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const router = useRouter();
  const [quantity, setQuantity] = useState("1");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitOrder() {
    const requestedQuantity = Number(quantity);
    if (
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity < 1 ||
      requestedQuantity > stock
    ) {
      setError("Informe uma quantidade disponível em estoque.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) {
        throw new Error("Não foi possível obter uma sessão válida do Clerk.");
      }

      const order = await createOrder(token, [
        { productId, quantity: requestedQuantity },
      ]);
      router.push(`/profile/orders/${encodeURIComponent(order.id)}`);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível criar o pedido.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-2 text-sm">
        Quantidade
        <Input
          className="w-24"
          disabled={stock < 1 || isSubmitting}
          max={stock}
          min={1}
          onChange={(event) => setQuantity(event.target.value)}
          type="number"
          value={quantity}
        />
      </label>
      {!isLoaded ? (
        <Button disabled variant="outline">Carregando...</Button>
      ) : isSignedIn ? (
        <Button
          disabled={stock < 1 || isSubmitting}
          onClick={submitOrder}
          variant="outline"
        >
          {isSubmitting ? "Criando pedido..." : "Comprar"}
        </Button>
      ) : (
        <SignInButton mode="modal">
          <Button disabled={stock < 1} variant="outline">
            Entrar para comprar
          </Button>
        </SignInButton>
      )}
      {error && (
        <p role="alert" className="max-w-56 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
