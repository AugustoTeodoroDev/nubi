import Link from "next/link";
import { Shield, ShoppingCart } from "lucide-react";
import { Button } from "./ui/button";
import { Show, SignInButton } from "@clerk/nextjs";
import ProfileButton from "./ProfileButton";

export default function Navbar() {
  return (
    <nav className="p-4 flex justify-between border-b border-black items-center">
      <Link href="/" className="font-bold text-xl">
        Nubi
      </Link>

      <Button
        nativeButton={false}
        render={<Link href="/products" />}
        variant="outline"
      >
        Produtos
      </Button>

      <div className="flex gap-4 items-center">
        <Button variant="outline">
          <ShoppingCart />
        </Button>

        <Button
          aria-label="Administração"
          nativeButton={false}
          render={<Link href="/admin" />}
          variant="outline"
        >
          <Shield />
        </Button>

        <Show when="signed-out">
          <SignInButton mode="modal">
            <Button variant="outline">Login</Button>
          </SignInButton>
        </Show>

        <Show when="signed-in">
          <ProfileButton />
        </Show>
      </div>
    </nav>
  );
}
