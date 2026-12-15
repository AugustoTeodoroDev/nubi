import { Card } from "@/components/ui/card";
import type { ProductsResponse } from "@/lib/types/product/ProductType";
import ProductCard from "./ProductCard";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type Props = {
  products: ProductsResponse;
  search: string;
};

export default function ProductsCard({ products, search }: Props) {
  const totalPages = Math.max(1, Math.ceil(products.total / products.limit));

  return (
    <Card className="p-4">
      <form action="/products" className="mb-4 flex gap-2" role="search">
        <Input
          aria-label="Buscar produtos"
          defaultValue={search}
          maxLength={100}
          name="q"
          placeholder="Buscar produtos..."
          type="search"
        />
        <Button type="submit" variant="outline">
          Buscar
        </Button>
      </form>
      {products.items.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p className="p-4 text-muted-foreground">
          Nenhum produto disponível{search ? " para esta busca" : ""}.
        </p>
      )}
      {products.total > 0 && (
        <nav
          aria-label="Paginação dos produtos"
          className="flex items-center justify-between gap-3 border-t p-4 text-sm"
        >
          <span>
            Página {products.page} de {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              aria-disabled={products.page <= 1}
              nativeButton={false}
              render={
                <Link
                  aria-disabled={products.page <= 1}
                  href={`/products?${new URLSearchParams({
                    ...(search ? { q: search } : {}),
                    page: String(Math.max(1, products.page - 1)),
                  })}`}
                  tabIndex={products.page <= 1 ? -1 : undefined}
                />
              }
              variant="outline"
            >
              Anterior
            </Button>
            <Button
              aria-disabled={products.page >= totalPages}
              nativeButton={false}
              render={
                <Link
                  aria-disabled={products.page >= totalPages}
                  href={`/products?${new URLSearchParams({
                    ...(search ? { q: search } : {}),
                    page: String(Math.min(totalPages, products.page + 1)),
                  })}`}
                  tabIndex={products.page >= totalPages ? -1 : undefined}
                />
              }
              variant="outline"
            >
              Próxima
            </Button>
          </div>
        </nav>
      )}
    </Card>
  );
}
