import { UserType } from "./UserType";

export type UsersResponse = {
  data: UserType[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};
