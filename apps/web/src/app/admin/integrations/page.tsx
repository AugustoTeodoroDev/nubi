import Link from "next/link";

export default function Integrations() {
  return (
    <main className="p-4">
      <section className="grid grid-cols-2 gap-4">
        <Link
          href={"/admin/integrations/auth"}
          className="cursor-pointer hover:bg-black/5"
        >
          <div className="p-2 shadow shadow-black rounded-xl text-center">
            <p className="font-bold">Autenticação</p>
          </div>
        </Link>
        <Link
          href={"/admin/integrations/database"}
          className="cursor-pointer hover:bg-black/5"
        >
          <div className="p-2 shadow shadow-black rounded-xl text-center">
            <p className="font-bold">Banco de Dados</p>
          </div>
        </Link>
        <Link
          href={"/admin/integrations/shipping"}
          className="cursor-pointer hover:bg-black/5"
        >
          <div className="p-2 shadow shadow-black rounded-xl text-center">
            <p className="font-bold">Envio</p>
          </div>
        </Link>
        <Link
          href={"/admin/integrations/payment"}
          className="cursor-pointer hover:bg-black/5"
        >
          <div className="p-2 shadow shadow-black rounded-xl text-center">
            <p className="font-bold">Pagamento</p>
          </div>
        </Link>
        <Link
          href={"/admin/integrations/social"}
          className="cursor-pointer hover:bg-black/5"
        >
          <div className="p-2 shadow shadow-black rounded-xl text-center">
            <p className="font-bold">Social</p>
          </div>
        </Link>
      </section>
    </main>
  );
}
