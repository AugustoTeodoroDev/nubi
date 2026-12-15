"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

type Props = {
  id: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function FavoriteButton({ id }: Props) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();

  const [favoriteStatus, setFavoriteStatus] = useState<{
    userId: string;
    productId: string;
    isFavorite: boolean;
  } | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const isFavoriteStatusLoaded =
    favoriteStatus?.userId === userId && favoriteStatus?.productId === id;
  const isFavorite = Boolean(
    isFavoriteStatusLoaded && favoriteStatus?.isFavorite,
  );

  useEffect(() => {
    const authenticatedUserId = userId;
    if (!isLoaded || !isSignedIn || !authenticatedUserId) return;

    let cancelled = false;

    async function loadFavorite(authenticatedUserId: string) {
      let loadedIsFavorite = false;

      try {
        const token = await getToken();
        if (!token) {
          throw new Error("Não foi possível obter uma sessão válida do Clerk.");
        }

        const response = await fetch(
          new URL(`/api/favorites/${encodeURIComponent(id)}`, API_URL),
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        if (!response.ok) {
          throw new Error(
            `Não foi possível consultar o favorito (HTTP ${response.status}).`,
          );
        }

        const data: { isFavorite: boolean } = await response.json();

        loadedIsFavorite = data.isFavorite;
      } catch (error) {
        console.error("Erro ao consultar favorito:", error);
      } finally {
        if (!cancelled) {
          setFavoriteStatus({
            userId: authenticatedUserId,
            productId: id,
            isFavorite: loadedIsFavorite,
          });
        }
      }
    }

    void loadFavorite(authenticatedUserId);

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, userId, id, getToken]);

  async function toggleFavorite() {
    if (!isSignedIn || !userId || !isFavoriteStatusLoaded || isUpdating) return;

    setIsUpdating(true);

    try {
      const token = await getToken();
      if (!token) {
        throw new Error("Não foi possível obter uma sessão válida do Clerk.");
      }

      const nextIsFavorite = !isFavorite;
      const response = await fetch(
        new URL(`/api/favorites/${encodeURIComponent(id)}`, API_URL),
        {
          method: nextIsFavorite ? "POST" : "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (!response.ok) {
        throw new Error(
          `Não foi possível atualizar o favorito (HTTP ${response.status}).`,
        );
      }

      setFavoriteStatus({ userId, productId: id, isFavorite: nextIsFavorite });
    } catch (error) {
      console.error("Erro ao atualizar favorito:", error);
    } finally {
      setIsUpdating(false);
    }
  }

  if (!isLoaded) {
    return (
      <Button variant="outline" disabled aria-label="Carregando favoritos">
        <Heart aria-hidden="true" />
      </Button>
    );
  }

  if (!isSignedIn) {
    return (
      <SignInButton mode="modal">
        <Button
          variant="outline"
          aria-label="Entrar para adicionar aos favoritos"
        >
          <Heart aria-hidden="true" />
        </Button>
      </SignInButton>
    );
  }

  return (
    <Button
      variant="outline"
      disabled={!isFavoriteStatusLoaded || isUpdating}
      onClick={toggleFavorite}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"
      }
    >
      <Heart
        aria-hidden="true"
        className={isFavorite ? "fill-current text-foreground" : ""}
      />
    </Button>
  );
}
