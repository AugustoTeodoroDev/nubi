import { auth } from "@clerk/nextjs/server";

export async function getAdminApiHeaders(): Promise<Record<string, string>> {
  const { getToken } = await auth();
  const token = await getToken();

  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getApiUrl() {
  return process.env.API_URL ?? "http://localhost:3001";
}

export async function getCurrentUserRole(): Promise<string | null> {
  const response = await fetch(new URL("/api/users/me", getApiUrl()), {
    headers: await getAdminApiHeaders(),
    cache: "no-store",
  });

  if (response.status === 401) {
    return null;
  }
  if (!response.ok) {
    throw new Error(
      `Erro ao verificar acesso administrativo: ${response.status}`,
    );
  }

  const user: { role: string } = await response.json();
  return user.role;
}
