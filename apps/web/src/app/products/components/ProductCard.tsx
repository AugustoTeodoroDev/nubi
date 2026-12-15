import { Card } from "@/components/ui/card";
import type { ProductType } from "@/lib/types/product/ProductType";
import Image from "next/image";
import Link from "next/link";

type Props = {
  product: ProductType;
};

export default function ProductCard({ product }: Props) {
  const media = product.media[0];

  return (
    <Link href={`/products/${product.id}`} className="h-fit">
      <Card className="cursor-pointer hover:bg-black/5">
        <div className="flex justify-center">
          {media ? (
            media.mediaType === "VIDEO" ? (
              <video
                src={media.url}
                aria-label={media.altText ?? product.name}
                className="aspect-3/2 w-full object-cover"
                preload="metadata"
                muted
              />
            ) : (
              <Image
                src={media.url}
                alt={media.altText ?? product.name}
                width={200}
                height={200}
                unoptimized
                className="object-cover"
              />
            )
          ) : (
            <div className="flex justify-center p-2 border-black border font-bold">
              <p>Sem imagem</p>
            </div>
          )}
        </div>
        <div className="flex justify-center">
          <p className="text-lg">{product.name}</p>
        </div>
        <div className="flex justify-center">
          <p className="font-bold">
            {Number(product.price).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </p>
        </div>
      </Card>
    </Link>
  );
}
