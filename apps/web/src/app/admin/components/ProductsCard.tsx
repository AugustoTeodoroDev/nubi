import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminProducts, getActiveProducts } from "@/lib/api/products";
import Link from "next/link";

export default async function ProductsCard() {
  const [allProducts, activeProducts] = await Promise.all([
    getAdminProducts("", 1, 1),
    getActiveProducts(),
  ]);

  const totalProducts = allProducts.total;
  const totalActiveProducts = activeProducts.total;

  return (
    <Card>
      <CardHeader className="flex justify-between items-center">
        <CardTitle>Produtos</CardTitle>

        <div className="flex gap-4">
          <Link href="/admin/products">
            <Button variant="outline">Ver Todos</Button>
          </Link>

          <Link href="/admin/products/new">
            <Button variant="outline">Novo Produto</Button>
          </Link>
        </div>
      </CardHeader>

      <CardContent>
        <div className="flex gap-4 items-center">
          <p className="font-bold">Totais:</p>
          <p className="text-lg">{totalProducts}</p>
        </div>

        <div className="flex gap-4 items-center">
          <p className="font-bold">Ativos:</p>
          <p className="text-lg">{totalActiveProducts}</p>
        </div>
      </CardContent>
    </Card>
  );
}
