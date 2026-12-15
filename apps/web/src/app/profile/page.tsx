import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";

export default function Profile() {
  return (
    <main className="p-4 flex flex-col gap-4">
      <h1 className="p-2 rounded-lg shadow shadow-black w-fit">Perfil</h1>
      <div className="flex justify-between shadow shadow-black rounded-lg p-2">
        <Link href={"/profile/orders"}>
          <Button variant={"outline"}>Meus Pedidos</Button>
        </Link>
        <Link href={"/profile/products"}>
          <Button variant={"outline"}>Meus Produtos</Button>
        </Link>
        <Link href={"/profile/favourites"}>
          <Button variant={"outline"}>
            Favoritos <Heart />
          </Button>
        </Link>
      </div>
    </main>
  );
}
