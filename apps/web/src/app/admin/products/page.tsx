import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Package,
  PackagePlus,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatPrice } from "@/lib/utils";
import { getAdminProducts } from "@/lib/api/products";

type SearchParams = {
  q?: string | string[];
  page?: string | string[];
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function productsHref(search: string, page: number) {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/products?${query}` : "/admin/products";
}

function ProductsLoading() {
  return (
    <Card>
      <CardContent className="p-6 text-sm text-muted-foreground">
        Carregando produtos...
      </CardContent>
    </Card>
  );
}

export default function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<ProductsLoading />}>
      <AdminProductsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminProductsContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const search = firstValue(params.q).trim().slice(0, 100);
  const requestedPage = Number(firstValue(params.page));
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const products = await getAdminProducts(search, page, 24);
  const totalPages = Math.max(1, Math.ceil(products.total / products.limit));
  const firstItem =
    products.total === 0 ? 0 : (products.page - 1) * products.limit + 1;
  const lastItem = Math.min(products.page * products.limit, products.total);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-muted-foreground">
            Administração
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">Produtos</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Gerencie o catálogo de produtos da Nubi, incluindo itens inativos e
            sem estoque.
          </p>
        </div>
        <Link href={"/admin/products/new"}>
          <Button variant={"outline"}>Novo Produto</Button>
        </Link>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Catálogo Nubi</CardTitle>
          <CardDescription>
            {products.total} {products.total === 1 ? "produto" : "produtos"}
            {search ? ` encontrados para “${search}”` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action="/admin/products"
            className="mb-6 flex flex-col gap-2 sm:flex-row"
            role="search"
          >
            <label className="sr-only" htmlFor="product-search">
              Buscar produto por nome
            </label>
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
                defaultValue={search}
                id="product-search"
                maxLength={100}
                name="q"
                placeholder="Buscar por nome ou SKU"
                type="search"
              />
            </div>
            <Button type="submit" variant="outline">
              Buscar
            </Button>
          </form>

          {products.items.length > 0 ? (
            <div className="divide-y rounded-lg border">
              {products.items.map((product) => (
                <Link
                  className="flex flex-wrap items-center gap-4 p-4 transition-colors hover:bg-muted/50 sm:flex-nowrap"
                  href={`/admin/products/${encodeURIComponent(product.id)}`}
                  key={product.id}
                >
                  <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                    {product.media[0]?.mediaType === "IMAGE" ? (
                      <Image
                        alt={product.media[0].altText ?? product.name}
                        className="object-cover"
                        fill
                        sizes="64px"
                        src={product.media[0].url}
                        unoptimized
                      />
                    ) : (
                      <Package
                        aria-hidden="true"
                        className="size-6 text-muted-foreground"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{product.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      SKU: {product.sku ?? "não informado"}
                    </p>
                  </div>
                  <div className="min-w-28 text-sm">
                    <p className="font-medium">{formatPrice(product.price)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Estoque: {product.stock}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      product.status === "ACTIVE"
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {product.status === "ACTIVE" ? "Ativo" : "Inativo"}
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-lg border border-dashed px-6 py-12 text-center">
              <PackagePlus
                aria-hidden="true"
                className="size-9 text-muted-foreground"
              />
              <h2 className="mt-4 font-medium">
                {search
                  ? "Nenhum produto encontrado"
                  : "O catálogo Nubi ainda está vazio"}
              </h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {search
                  ? "Tente buscar por outro nome ou SKU."
                  : "Cadastre o primeiro produto para começar a organizar o catálogo da Nubi."}
              </p>
              {!search && (
                <Button
                  className="mt-5"
                  nativeButton={false}
                  render={<Link href="/admin/products/new" />}
                  variant="outline"
                >
                  Novo produto
                </Button>
              )}
            </div>
          )}

          {products.total > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>
                Exibindo {firstItem}–{lastItem} de {products.total}
              </span>
              <nav aria-label="Paginação dos produtos" className="flex gap-2">
                <Button
                  aria-disabled={products.page <= 1}
                  nativeButton={false}
                  render={
                    <Link
                      aria-disabled={products.page <= 1}
                      href={productsHref(
                        search,
                        Math.max(1, products.page - 1),
                      )}
                      tabIndex={products.page <= 1 ? -1 : undefined}
                    />
                  }
                  variant="outline"
                >
                  <ArrowLeft aria-hidden="true" />
                  Anterior
                </Button>
                <span className="flex items-center px-2">
                  Página {products.page} de {totalPages}
                </span>
                <Button
                  aria-disabled={products.page >= totalPages}
                  nativeButton={false}
                  render={
                    <Link
                      aria-disabled={products.page >= totalPages}
                      href={productsHref(
                        search,
                        Math.min(totalPages, products.page + 1),
                      )}
                      tabIndex={products.page >= totalPages ? -1 : undefined}
                    />
                  }
                  variant="outline"
                >
                  Próxima
                  <ArrowRight aria-hidden="true" />
                </Button>
              </nav>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
