import { Button } from "@/components/ui/button";
import { IconBrandInstagram, IconBrandWhatsapp } from "@tabler/icons-react";
import Link from "next/link";

export default function Social() {
  return (
    <main className="p-4">
      <div className="grid grid-cols-2 gap-4">
        <Button
          nativeButton={false}
          variant={"outline"}
          render={<Link href="/admin/integrations/social/instagram" />}
        >
          <IconBrandInstagram /> Instagram
        </Button>
        <Button
          nativeButton={false}
          variant={"outline"}
          render={<Link href="/admin/integrations/social/whatsapp" />}
        >
          <IconBrandWhatsapp /> Whatsapp
        </Button>
      </div>
    </main>
  );
}
