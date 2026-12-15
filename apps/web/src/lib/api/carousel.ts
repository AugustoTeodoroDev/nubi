import { getApiUrl } from "./admin";
import type { CarouselItemType } from "../types/carousel/CarouselItemType";

export async function getCarouselItems(): Promise<CarouselItemType[]> {
  const response = await fetch(new URL("/api/carousel", getApiUrl()), {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Não foi possível carregar as mídias do carrossel (HTTP ${response.status}).`,
    );
  }

  return (await response.json()) as CarouselItemType[];
}