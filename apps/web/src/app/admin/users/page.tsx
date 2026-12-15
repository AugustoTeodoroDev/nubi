import { Users } from "lucide-react";
import SectionPlaceholder from "../components/SectionPlaceholder";

export default function AdminUsersPage() {
  return (
    <SectionPlaceholder
      description="A gestão de usuários ainda está sendo preparada. Em breve, você poderá consultar as contas cadastradas nesta área."
      icon={Users}
      title="Usuários em breve"
    />
  );
}
