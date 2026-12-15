import { Suspense } from "react";
import OrderDetails from "./order-details";

async function OrderContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetails id={id} />;
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-4">
      <Suspense fallback={<p className="text-muted-foreground">Carregando pedido...</p>}>
        <OrderContent params={params} />
      </Suspense>
    </main>
  );
}
