import { GetUserParams } from "../types/user/GetUserParams";
import { UsersResponse } from "../types/user/UsersResponse";
import { getAdminApiHeaders, getApiUrl } from "./admin";

export async function getUsers(
  params: GetUserParams = {},
): Promise<UsersResponse> {
  const url = new URL("/api/users", getApiUrl());

  if (params.search) {
    url.searchParams.set("search", params.search);
  }

  if (params.role) {
    url.searchParams.set("role", params.role);
  }

  if (params.active !== undefined) {
    url.searchParams.set("active", String(params.active));
  }

  url.searchParams.set("page", String(params.page ?? 1));
  url.searchParams.set("limit", String(params.limit ?? 20));

  const response = await fetch(url, {
    headers: await getAdminApiHeaders(),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Erro ao buscar usuários: ${response.status}`);
  }

  return response.json();
}
