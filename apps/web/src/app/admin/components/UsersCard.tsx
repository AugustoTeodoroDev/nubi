import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getUsers } from "@/lib/api/users";
import Link from "next/link";

export default async function UsersCard() {
  const { meta } = await getUsers({
    page: 1,
    limit: 5,
  });
  return (
    <Card>
      <CardHeader className="flex justify-between items-center">
        <CardTitle>Usuários</CardTitle>
        <div className="flex gap-4">
          <Link href={"/admin/users"}>
            <Button variant={"outline"}>Ver Todos</Button>
          </Link>
          <Link href={"/admin/users/new"}>
            <Button variant={"outline"}>Novo Admin</Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-4 items-center">
          <p className="font-bold">Usuários:</p>
          <p className="text-lg">{meta.total}</p>
        </div>
        <div className="flex gap-4 items-center">
          <p className="font-bold">Lojas:</p>
          <p className="text-lg"></p>
        </div>
        <div className="flex gap-4 items-center">
          <p className="font-bold">Administradores:</p>
          <p className="text-lg"></p>
        </div>
      </CardContent>
    </Card>
  );
}
