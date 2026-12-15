import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, PackageSearch, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getProduct } from "@/lib/api/products";
import { formatPrice } from "@/lib/utils";
import FavoriteButton from "./components/FavoriteButton";
import OrderNowButton from "./components/OrderNowButton";
import ShippingCalculator from "./components/ShippingCalculator";

async function ProductDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
      <Button
        className="mb-6"
        nativeButton={false}
        render={<Link href="/products" />}
        variant="ghost"
      >
        <ArrowLeft aria-hidden="true" />
        Voltar para a Home
      </Button>

      <section className="grid gap-8 lg:grid-cols-2">
        <section aria-label="Mídias do produto" className="space-y-4">
          {product.media.length > 0 ? (
            product.media.map((media) => (
              <div
                className="rounded-xl shadow shadow-black p-2"
                key={media.id}
              >
                {media.mediaType === "VIDEO" ? (
                  <video
                    aria-label={media.altText ?? product.name}
                    className="aspect-square w-full object-contain"
                    controls
                    playsInline
                    src={media.url}
                  />
                ) : (
                  <div className="relative aspect-square">
                    <Image
                      alt={media.altText ?? product.name}
                      className="object-cover"
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      src={media.url}
                      unoptimized
                    />
                  </div>
                )}
              </div>
            ))
          ) : (
            <Card className="flex aspect-square items-center justify-center">
              <CardContent className="flex flex-col items-center gap-3 text-center text-muted-foreground">
                <PackageSearch aria-hidden="true" className="size-10" />
                <span>Este produto ainda não tem fotos ou vídeos.</span>
              </CardContent>
            </Card>
          )}
        </section>

        <section className="space-y-5">
          <div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              {product.name}
            </h1>
          </div>
          <p className="text-2xl font-semibold">{formatPrice(product.price)}</p>
          <p className="text-sm text-muted-foreground">
            {product.stock}
            {product.stock === 1
              ? " unidade disponível"
              : " unidades disponíveis"}
          </p>
          {product.sku && (
            <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
          )}
          <div className="border-t pt-5">
            <h2 className="font-semibold">Descrição</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
              {product.description || "Nenhuma descrição informada."}
            </p>
          </div>
          <ShippingCalculator
            productId={product.id}
            stock={product.stock}
            weight={product.weight}
            height={product.height}
            width={product.width}
            length={product.length}
          />
          <div className="flex gap-4">
            <FavoriteButton id={product.id} />
            <Button variant={"outline"}>
              <ShoppingCart />
            </Button>
            <OrderNowButton productId={product.id} stock={product.stock} />
          </div>
        </section>
      </section>
    </main>
  );
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
          <p className="text-muted-foreground">Carregando produto...</p>
        </main>
      }
    >
      <ProductDetails params={params} />
    </Suspense>
  );
}
