import { auth } from "@clerk/nextjs/server";

export async function getAdminApiHeaders(): Promise<Record<string, string>> {
  const { getToken } = await auth();
  const token = await getToken();

  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getApiUrl() {
  return process.env.API_URL ?? "http://localhost:3001";
}
