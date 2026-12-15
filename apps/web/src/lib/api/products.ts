import { notFound } from "next/navigation";
import { getAdminApiHeaders, getApiUrl } from "./admin";
import type {
  ProductsResponse,
  ProductType,
} from "../types/product/ProductType";

const PUBLIC_API_URL =
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:3001";

export async function getProducts(
  search = "",
  page = 1,
): Promise<ProductsResponse> {
  const url = new URL("/api/products/actives", PUBLIC_API_URL);

  if (search) url.searchParams.set("q", search);
  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", "24");

  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar os produtos (HTTP ${response.status}).`,
    );
  }

  return (await response.json()) as ProductsResponse;
}

export async function getAdminProducts(
  search = "",
  page = 1,
  limit = 24,
): Promise<ProductsResponse> {
  const url = new URL("/api/products/all", getApiUrl());

  if (search) url.searchParams.set("q", search);

  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", String(limit));

  const response = await fetch(url, {
    cache: "no-store",
    headers: await getAdminApiHeaders(),
  });

  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar os produtos (HTTP ${response.status}).`,
    );
  }

  return (await response.json()) as ProductsResponse;
}

export async function getActiveProducts(): Promise<ProductsResponse> {
  const url = new URL("/api/products/actives", PUBLIC_API_URL);

  url.searchParams.set("page", "1");
  url.searchParams.set("limit", "1");

  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Não foi possível carregar os produtos ativos.");
  }

  return (await response.json()) as ProductsResponse;
}

export async function getProduct(id: string): Promise<ProductType> {
  const apiUrl = process.env.API_URL ?? "http://localhost:3001";

  const response = await fetch(
    new URL(`/api/products/${encodeURIComponent(id)}`, apiUrl),
    { cache: "no-store" },
  );

  if (response.status === 404) {
    notFound();
  }

  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar o produto (HTTP ${response.status}).`,
    );
  }

  return (await response.json()) as ProductType;
}
