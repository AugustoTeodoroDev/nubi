import Link from "next/link";
import { ArrowLeft, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ProductNotFound() {
  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardContent className="flex flex-col items-center p-8 text-center">
        <PackageSearch
          aria-hidden="true"
          className="size-10 text-muted-foreground"
        />
        <h1 className="mt-4 text-xl font-semibold">Produto não encontrado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          O produto pode ter sido removido ou não pertence ao catálogo
          configurado.
        </p>
        <Button
          className="mt-5"
          nativeButton={false}
          render={<Link href="/admin/products" />}
          variant="outline"
        >
          <ArrowLeft aria-hidden="true" />
          Voltar para produtos
        </Button>
      </CardContent>
    </Card>
  );
}
