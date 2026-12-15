import type { OrderItemInput, OrderType } from "@/lib/types/order/OrderType";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

async function request<T>(
  path: string,
  token: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(new URL(`/api${path}`, API_URL), {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Não foi possível concluir a operação (HTTP ${response.status}).`;

    try {
      const body: { message?: string | string[] } = await response.json();
      if (typeof body.message === "string") {
        message = body.message;
      } else if (Array.isArray(body.message)) {
        message = body.message.join(" ");
      }
    } catch {
      // Keep the HTTP error message when the server does not return JSON.
    }

    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function listOrders(token: string) {
  return request<OrderType[]>("/orders", token);
}

export function getOrder(token: string, orderId: string) {
  return request<OrderType>(`/orders/${encodeURIComponent(orderId)}`, token);
}

export function createOrder(token: string, items: OrderItemInput[]) {
  return request<OrderType>("/orders", token, {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}

export function updateOrder(
  token: string,
  orderId: string,
  items: OrderItemInput[],
) {
  return request<OrderType>(`/orders/${encodeURIComponent(orderId)}`, token, {
    method: "PATCH",
    body: JSON.stringify({ items }),
  });
}

export function cancelOrder(token: string, orderId: string) {
  return request<{ success: true; status: "CANCELLED" }>(
    `/orders/${encodeURIComponent(orderId)}`,
    token,
    { method: "DELETE" },
  );
}
