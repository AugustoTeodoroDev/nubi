import { UserRole } from "./UserRole";

export type UserType = {
  id: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
};
