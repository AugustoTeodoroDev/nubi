import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Package } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import EditProductForm from "../components/edit-product-form";
import ProductMediaManager from "../components/product-media-manager";

import { formatDate, formatPrice } from "@/lib/utils";
import { getProduct } from "@/lib/api/products";

type AdminProductPageProps = {
  params: Promise<{ id: string }>;
};

export default function AdminProductPage({ params }: AdminProductPageProps) {
  return (
    <Suspense fallback={<ProductPageLoading />}>
      <AdminProductContent params={params} />
    </Suspense>
  );
}

async function AdminProductContent({ params }: AdminProductPageProps) {
  const { id } = await params;
  const product = await getProduct(id);
  const mainMedia = product.media[0];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="space-y-4">
        <Button
          nativeButton={false}
          render={<Link href="/admin/products" />}
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" />
          Voltar para produtos
        </Button>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-muted-foreground">
              Administração · Produtos
            </p>

            <h1 className="text-3xl font-semibold tracking-tight">
              {product.name}
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              SKU {product.sku ?? "não cadastrado"}
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              product.status === "ACTIVE"
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {product.status === "ACTIVE" ? "Ativo" : "Inativo"}
          </span>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Editar produto</CardTitle>
          </CardHeader>

          <CardContent className="p-6 pt-0 sm:p-8 sm:pt-0">
            <EditProductForm product={product} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Resumo</CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-muted">
                {mainMedia?.mediaType === "IMAGE" ? (
                  <Image
                    alt={mainMedia.altText ?? product.name}
                    className="object-contain"
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    src={mainMedia.url}
                    unoptimized
                  />
                ) : mainMedia?.mediaType === "VIDEO" ? (
                  <video
                    aria-label={mainMedia.altText ?? product.name}
                    className="h-full w-full object-contain"
                    controls
                    src={mainMedia.url}
                  />
                ) : (
                  <Package
                    aria-hidden="true"
                    className="size-12 text-muted-foreground"
                  />
                )}
              </div>

              <SummaryRow label="Preço">
                {formatPrice(product.price)}
              </SummaryRow>

              <SummaryRow label="Estoque">{product.stock}</SummaryRow>

              <SummaryRow label="Peso">
                {product.weight ? `${product.weight} kg` : "Não informado"}
              </SummaryRow>

              <SummaryRow label="Criado em">
                {formatDate(product.createdAt)}
              </SummaryRow>

              <SummaryRow label="Atualizado em">
                {formatDate(product.updatedAt)}
              </SummaryRow>
            </CardContent>
          </Card>
        </div>
      </div>

      <ProductMediaManager
        initialMedia={product.media}
        productId={product.id}
        productName={product.name}
      />
    </div>
  );
}

function ProductPageLoading() {
  return (
    <div aria-live="polite" className="mx-auto w-full max-w-6xl space-y-6">
      <div className="h-9 w-44 animate-pulse rounded-md bg-muted" />

      <div className="space-y-3">
        <div className="h-4 w-48 animate-pulse rounded bg-muted" />
        <div className="h-9 w-72 animate-pulse rounded bg-muted" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <div className="h-130 animate-pulse rounded-xl bg-muted" />
        <div className="h-130 animate-pulse rounded-xl bg-muted" />
      </div>

      <div className="h-48 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

function SummaryRow({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <div className="flex flex-wrap justify-between gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="break-all text-right font-medium">{children}</span>
    </div>
  );
}
