import { Suspense } from "react";
import { getProducts } from "@/lib/api/products";
import ProductsCard from "./components/ProductsCard";
import type { ProductsResponse } from "@/lib/types/product/ProductType";

type SearchParams = {
  q?: string | string[];
  page?: string | string[];
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

async function ProductsContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const search = firstValue(params.q).trim().slice(0, 100);
  const requestedPage = Number(firstValue(params.page));
  const page =
    Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const products: ProductsResponse = await getProducts(search, page);
  return <ProductsCard products={products} search={search} />;
}

export default function Products({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="p-4 flex flex-col gap-4">
      <h1 className="rounded-lg p-2 font-bold shadow shadow-black w-fit">
        Produtos
      </h1>
      <Suspense
        fallback={
          <div className="flex justify-center p-2 border border-black">
            <p className="font-bold">Carregando...</p>
          </div>
        }
      >
        <ProductsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
