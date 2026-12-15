import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Configs() {
  return (
    <main className="p-4">
      <section>
        <div className="grid grid-cols-4 gap-4">
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href={"/admin/configs/carousel"} />}
          >
            Carrossel
          </Button>
        </div>
      </section>
    </main>
  );
}
