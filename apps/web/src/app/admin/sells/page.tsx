import { ShoppingBag } from "lucide-react";
import SectionPlaceholder from "../components/SectionPlaceholder";

export default function AdminSalesPage() {
  return (
    <SectionPlaceholder
      description="A gestão de vendas ainda está sendo preparada. Quando estiver disponível, você poderá acompanhar pedidos e seus status por aqui."
      icon={ShoppingBag}
      title="Vendas em breve"
    />
  );
}
