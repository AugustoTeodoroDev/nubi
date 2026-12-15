import { Suspense } from "react";
import ProductsCard from "./components/ProductsCard";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import UsersCard from "./components/UsersCard";

export default function Admin() {
  return (
    <div className="mx-auto w-full max-w-6xl flex flex-col gap-4">
      <Suspense
        fallback={
          <Card>
            <CardHeader>
              <CardTitle className="text-muted-foreground">
                Carregando...
              </CardTitle>
            </CardHeader>
          </Card>
        }
      >
        <ProductsCard />
      </Suspense>
      <Suspense
        fallback={
          <Card>
            <CardHeader>
              <CardTitle className="text-muted-foreground">
                Carregando...
              </CardTitle>
            </CardHeader>
          </Card>
        }
      >
        <UsersCard />
      </Suspense>
    </div>
  );
}
