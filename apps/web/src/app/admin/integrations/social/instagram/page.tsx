import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Instagram() {
  return (
    <main className="p-4">
      <Card>
        <CardHeader>
          <CardTitle>Conectado ou desconectado</CardTitle>
          <CardAction>
            Conectar(Se Desconectado) ou Desconectar(Se Conectado)
          </CardAction>
        </CardHeader>
        <CardContent>
          <Button>Posts</Button>
          <Button>Storyes</Button>
          <Button>Directs</Button>
          <Button>Comentários</Button>
        </CardContent>
      </Card>
    </main>
  );
}
