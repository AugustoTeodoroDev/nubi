import type { MediaType } from "./MediaType";

export type ProductType = {
  id: string;
  name: string;
  description: string | null;
  sku: string | null;
  status: "ACTIVE" | "INACTIVE";
  price: string;
  stock: number;
  weight: string | null;
  height: string | null;
  width: string | null;
  length: string | null;
  media: MediaType[];
  createdAt: string;
  updatedAt: string;
};

export type ProductsResponse = {
  items: ProductType[];
  page: number;
  limit: number;
  total: number;
};
