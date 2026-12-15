import { UserRole } from "./UserRole";

export type UserType = {
  id: string;
  username: string;
  name: string;
  email: string | null;
  cellphone: string | null;
  birthday: string | null;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};
