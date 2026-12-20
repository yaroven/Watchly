import Role from "@/types/role";
import { apiDateSchema } from "@shared/api/response-schemas";
import { z } from "zod";

export { Role };

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: z.enum(Role),
  createdAt: apiDateSchema,
});

export type User = z.infer<typeof userSchema>;

export interface GetAllUsersDto {
  page?: number;
  limit?: number;
  searchString?: string;
  role?: Role;
}

export interface UpdateUserRoleDto {
  role: Role;
}
