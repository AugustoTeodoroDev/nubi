import OrdersList from "./orders-list";

export default function OrdersPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 p-4">
      <h1 className="text-2xl font-bold">Meus pedidos</h1>
      <OrdersList />
    </main>
  );
}
