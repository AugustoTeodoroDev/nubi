"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  cancelOrder,
  getOrder,
  updateOrder,
} from "@/lib/api/orders";
import type { OrderType } from "@/lib/types/order/OrderType";

type OrderState = {
  userId: string;
  orderId: string;
  order?: OrderType;
  error?: string;
};

function formatPrice(price: string) {
  return Number(price).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function statusLabel(status: OrderType["status"]) {
  return {
    PENDING: "Pendente",
    PAID: "Pago",
    CANCELLED: "Cancelado",
  }[status];
}

type Props = {
  id: string;
};

export default function OrderDetails({ id }: Props) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const [orderState, setOrderState] = useState<OrderState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const currentOrder =
    orderState &&
    orderState.userId === userId &&
    orderState.orderId === id
      ? orderState.order
      : undefined;
  const currentError =
    orderState &&
    orderState.userId === userId &&
    orderState.orderId === id
      ? orderState.error
      : undefined;

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;

    let cancelled = false;

    async function loadOrder(authenticatedUserId: string) {
      try {
        const token = await getToken();
        if (!token) {
          throw new Error("Não foi possível obter uma sessão válida do Clerk.");
        }

        const order = await getOrder(token, id);
        if (!cancelled) {
          setOrderState({ userId: authenticatedUserId, orderId: id, order });
        }
      } catch (error) {
        if (!cancelled) {
          setOrderState({
            userId: authenticatedUserId,
            orderId: id,
            error:
              error instanceof Error
                ? error.message
                : "Não foi possível carregar o pedido.",
          });
        }
      }
    }

    void loadOrder(userId);

    return () => {
      cancelled = true;
    };
  }, [getToken, id, isLoaded, isSignedIn, userId]);

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentOrder || !userId || isSaving) return;

    const formData = new FormData(event.currentTarget);
    const enteredItems = currentOrder.items.map((item) => ({
      productId: item.product.id,
      quantity: Number(formData.get(`quantity-${item.id}`)),
    }));

    if (
      enteredItems.some(
        (item) =>
          !Number.isInteger(item.quantity) ||
          item.quantity < 0 ||
          item.quantity > 2_000_000_000,
      )
    ) {
      setMutationError("Informe quantidades inteiras válidas.");
      return;
    }

    const items = enteredItems.filter((item) => item.quantity > 0);
    if (items.length === 0) {
      setMutationError(
        "Mantenha ao menos um produto no pedido.",
      );
      return;
    }

    setIsSaving(true);
    setMutationError(null);
    try {
      const token = await getToken();
      if (!token) {
        throw new Error("Não foi possível obter uma sessão válida do Clerk.");
      }

      const order = await updateOrder(token, id, items);
      setOrderState({ userId, orderId: id, order });
    } catch (error) {
      setMutationError(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o pedido.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCancel() {
    if (!currentOrder || !userId || isSaving) return;

    setIsSaving(true);
    setMutationError(null);
    try {
      const token = await getToken();
      if (!token) {
        throw new Error("Não foi possível obter uma sessão válida do Clerk.");
      }

      await cancelOrder(token, id);
      setOrderState({
        userId,
        orderId: id,
        order: { ...currentOrder, status: "CANCELLED" },
      });
    } catch (error) {
      setMutationError(
        error instanceof Error
          ? error.message
          : "Não foi possível cancelar o pedido.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (!isLoaded) {
    return <p className="text-muted-foreground">Carregando sessão...</p>;
  }

  if (!isSignedIn) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4">
          <p>Entre para consultar este pedido.</p>
          <SignInButton mode="modal">
            <Button variant="outline">Entrar</Button>
          </SignInButton>
        </CardContent>
      </Card>
    );
  }

  if (currentError) {
    return <p role="alert" className="text-destructive">{currentError}</p>;
  }

  if (!currentOrder) {
    return <p className="text-muted-foreground">Carregando pedido...</p>;
  }

  const canEdit = currentOrder.status === "PENDING";

  return (
    <div className="space-y-6">
      <Button
        nativeButton={false}
        render={<Link href="/profile/orders" />}
        variant="ghost"
      >
        <ArrowLeft aria-hidden="true" />
        Voltar aos pedidos
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Pedido #{currentOrder.id}</CardTitle>
          <p className="text-muted-foreground">
            {new Date(currentOrder.createdAt).toLocaleString("pt-BR")} ·{" "}
            {statusLabel(currentOrder.status)}
          </p>
        </CardHeader>
        <CardContent>
          <form
            key={currentOrder.updatedAt}
            className="space-y-6"
            onSubmit={handleUpdate}
          >
            <div className="divide-y">
              {currentOrder.items.map((item) => (
                <div
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                  key={item.id}
                >
                  <div>
                    <p className="font-semibold">{item.product.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatPrice(item.unitPrice)} cada ·{" "}
                      {formatPrice(item.total)}
                    </p>
                  </div>
                  {canEdit ? (
                    <label className="flex items-center gap-2 text-sm">
                      Quantidade
                      <Input
                        className="w-24"
                        defaultValue={item.quantity}
                        min={0}
                        name={`quantity-${item.id}`}
                        type="number"
                      />
                    </label>
                  ) : (
                    <p>Quantidade: {item.quantity}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1 border-t pt-4 text-right">
              <p>Subtotal: {formatPrice(currentOrder.subtotal)}</p>
              {Number(currentOrder.discount) > 0 && (
                <p>Desconto: {formatPrice(currentOrder.discount)}</p>
              )}
              <p className="text-lg font-bold">
                Total: {formatPrice(currentOrder.total)}
              </p>
            </div>

            {mutationError && (
              <p role="alert" className="text-sm text-destructive">
                {mutationError}
              </p>
            )}

            {canEdit && (
              <div className="flex flex-wrap justify-end gap-3">
                <Button
                  disabled={isSaving}
                  onClick={handleCancel}
                  type="button"
                  variant="destructive"
                >
                  Cancelar pedido
                </Button>
                <Button disabled={isSaving} type="submit" variant="outline">
                  {isSaving ? "Salvando..." : "Salvar alterações"}
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
