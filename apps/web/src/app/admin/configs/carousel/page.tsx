
import { Suspense } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getCarouselItems } from "@/lib/api/carousel";
import { MediaType } from "@/lib/types/carousel/MediaType";
import { Preview } from "./components/Preview";

async function CarouselConfigContent() {
  const items = await getCarouselItems();

  const previewItems: MediaType[] = items.map(
    ({ id, url, type, altText }) => ({
      id,
      url,
      type,
      altText: altText ?? "",
    }),
  );

  return (
    <main className="p-4">
      <section className="flex justify-center">
        <div className="flex flex-col gap-4">
          <p className="font-bold text-center">Preview</p>
          <Preview items={previewItems} />
        </div>
      </section>

      <div>
        <Label>Tamanho:</Label>
        <Input placeholder="10cm" />
      </div>

      <div>
        <p>Adicionar mídias</p>
        <Input />
      </div>
    </main>
  );
}

export default function CarouselConfig() {
  return (
    <Suspense
      fallback={
        <main className="p-4">
          <p>Carregando configuração do carrossel...</p>
        </main>
      }
    >
      <CarouselConfigContent />
    </Suspense>
  );
}
