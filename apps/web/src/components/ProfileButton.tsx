"use client";

import { useUser } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";

export default function ProfileButton() {
  const { user, isLoaded } = useUser();

  if (!isLoaded || !user) return null;

  return (
    <Link
      href="/profile"
      aria-label="Meu perfil"
      title="Meu perfil"
      className="size-10 rounded-full overflow-hidden border border-border hover:ring-2 hover:ring-primary transition"
    >
      <Image
        src={user.imageUrl}
        alt="Foto de perfil"
        width={40}
        height={40}
        className="size-full object-cover"
      />
    </Link>
  );
}
