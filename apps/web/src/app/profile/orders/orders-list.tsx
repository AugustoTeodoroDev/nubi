"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listOrders } from "@/lib/api/orders";
import type { OrderType } from "@/lib/types/order/OrderType";

type OrdersState = {
  userId: string;
  orders?: OrderType[];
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

export default function OrdersList() {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const [ordersState, setOrdersState] = useState<OrdersState | null>(null);
  const currentOrders =
    ordersState && ordersState.userId === userId
      ? ordersState.orders
      : undefined;
  const currentError =
    ordersState && ordersState.userId === userId
      ? ordersState.error
      : undefined;

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;

    let cancelled = false;

    async function loadOrders(authenticatedUserId: string) {
      try {
        const token = await getToken();
        if (!token) {
          throw new Error("Não foi possível obter uma sessão válida do Clerk.");
        }

        const orders = await listOrders(token);
        if (!cancelled) {
          setOrdersState({ userId: authenticatedUserId, orders });
        }
      } catch (error) {
        if (!cancelled) {
          setOrdersState({
            userId: authenticatedUserId,
            error:
              error instanceof Error
                ? error.message
                : "Não foi possível carregar os pedidos.",
          });
        }
      }
    }

    void loadOrders(userId);

    return () => {
      cancelled = true;
    };
  }, [getToken, isLoaded, isSignedIn, userId]);

  if (!isLoaded) {
    return <p className="text-muted-foreground">Carregando sessão...</p>;
  }

  if (!isSignedIn) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4">
          <p>Entre para consultar seus pedidos.</p>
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

  if (!currentOrders) {
    return <p className="text-muted-foreground">Carregando pedidos...</p>;
  }

  if (currentOrders.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4">
          <p className="text-muted-foreground">Você ainda não tem pedidos.</p>
          <Button
            nativeButton={false}
            render={<Link href="/products" />}
            variant="outline"
          >
            Ver produtos
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {currentOrders.map((order) => (
        <Card key={order.id}>
          <CardHeader>
            <CardTitle>Pedido #{order.id}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p>{new Date(order.createdAt).toLocaleString("pt-BR")}</p>
              <p className="text-muted-foreground">
                {order.items.length}{" "}
                {order.items.length === 1 ? "produto" : "produtos"} ·{" "}
                {statusLabel(order.status)}
              </p>
              <p className="font-semibold">{formatPrice(order.total)}</p>
            </div>
            <Button
              nativeButton={false}
              render={<Link href={`/profile/orders/${order.id}`} />}
              variant="outline"
            >
              Ver pedido
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
