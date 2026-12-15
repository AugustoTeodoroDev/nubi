export type ShippingQuote = {
  id: string | number;
  serviceName: string;
  carrierName: string;
  price: number;
  deliveryDays: number | null;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export async function calculateShipping(
  productId: string,
  postalCode: string,
  quantity: number,
): Promise<ShippingQuote[]> {
  const response = await fetch(new URL("/api/shipping/quote", API_URL), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, postalCode, quantity }),
  });

  if (!response.ok) {
    let message = `Não foi possível calcular o frete (HTTP ${response.status}).`;
    try {
      const body = (await response.json()) as {
        message?: string | string[];
      };
      if (typeof body.message === "string") {
        message = body.message;
      } else if (Array.isArray(body.message)) {
        message = body.message.join(" ");
      }
    } catch {
      // Use the HTTP error message when the server does not return JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as ShippingQuote[];
}

export type MelhorEnvioStatus = {
  connected: boolean;
  expiresAt: string | null;
};

export async function getMelhorEnvioStatus(): Promise<MelhorEnvioStatus> {
  const response = await fetch(
    new URL("/api/shipping/melhor-envio/status", API_URL),
    { cache: "no-store" },
  );

  if (!response.ok) {
    throw new Error("Não foi possível consultar o status do Melhor Envio.");
  }

  return response.json();
}

export async function authorizeMelhorEnvio(): Promise<{ url: string }> {
  const response = await fetch(
    new URL("/api/shipping/melhor-envio/authorize", API_URL),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    },
  );

  if (!response.ok) {
    let message = "Não foi possível iniciar a autorização do Melhor Envio.";

    try {
      const body = (await response.json()) as {
        message?: string | string[];
      };

      if (typeof body.message === "string") message = body.message;
      else if (Array.isArray(body.message)) message = body.message.join(" ");
    } catch {}

    throw new Error(message);
  }

  const data = (await response.json()) as { url: string };

  if (!data.url) {
    throw new Error("A API não retornou a URL de autorização.");
  }

  return data;
}
