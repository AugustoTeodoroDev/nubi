import { UserRole } from "./UserRole";

export type GetUserParams = {
  search?: string;
  role?: UserRole;
  active?: boolean;
  page?: number;
  limit?: number;
};
