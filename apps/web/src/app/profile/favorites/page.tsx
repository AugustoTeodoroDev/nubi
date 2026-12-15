import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Favorites() {
  return (
    <main className="p-4">
      <Card>
        <CardHeader>
          <CardTitle className="font-bold">Favoritos</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Favorito 1</p>
          <p>Favorito 2</p>
          <p>Favorito 3</p>
          <p>Favorito 4</p>
        </CardContent>
      </Card>
    </main>
  );
}
