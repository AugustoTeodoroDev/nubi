"use client";

import * as React from "react";
import Autoplay from "embla-carousel-autoplay";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { MediaType } from "@/lib/types/carousel/MediaType";

type Props = {
  items: MediaType[];
  /** altura/proporção do slide. Ex.: "aspect-video", "aspect-[16/6]" */
  aspectClassName?: string;
  className?: string;
};

export function Preview({
  items,
  aspectClassName = "aspect-video",
  className = "w-full max-w-2xl",
}: Props) {
  const plugin = React.useMemo(
    () => Autoplay({ delay: 3000, stopOnInteraction: true }),
    [],
  );

  if (items.length === 0) {
    return (
      <div
        className={`${className} ${aspectClassName} flex items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground`}
      >
        Nenhuma mídia para pré-visualizar.
      </div>
    );
  }

  return (
    <Carousel
      // key força o Embla a reiniciar quando a lista ou a ordem mudam
      key={items.map((i) => i.id).join("|")}
      plugins={[plugin]}
      opts={{ loop: items.length > 1 }}
      className={className}
      onMouseEnter={() => plugin.stop()}
      onMouseLeave={() => plugin.reset()}
    >
      <CarouselContent>
        {items.map((item) => (
          <CarouselItem key={item.id}>
            <div
              className={`relative ${aspectClassName} overflow-hidden rounded-lg bg-muted`}
            >
              {item.type === "VIDEO" ? (
                <video
                  src={item.url}
                  className="h-full w-full object-cover"
                  autoPlay
                  loop
                  muted
                  playsInline
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={item.altText}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      {items.length > 1 && (
        <>
          <CarouselPrevious />
          <CarouselNext />
        </>
      )}
    </Carousel>
  );
}
