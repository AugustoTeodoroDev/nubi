export type OrderType = {
  id: string;
  status: "PENDING" | "PAID" | "CANCELLED";
  channel: "ONLINE" | "PHYSICAL";
  subtotal: string;
  discount: string;
  total: string;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    quantity: number;
    unitPrice: string;
    total: string;
    product: {
      id: string;
      name: string;
      sku: string | null;
      media: Array<{ url: string; altText: string | null }>;
    };
  }>;
  payments: Array<{
    id: string;
    method: "PIX" | "CASH" | "CARD";
    status: "PENDING" | "PAID" | "FAILED" | "CANCELLED";
    amount: string;
    expiresAt: string | null;
  }>;
};

export type OrderItemInput = {
  productId: string;
  quantity: number;
};
