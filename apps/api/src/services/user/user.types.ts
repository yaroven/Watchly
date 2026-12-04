import { Role } from "@prisma/client";

export interface UserInput {
  email: string;
  password: string;
  role?: Role;
}

export type UserUpdate = Partial<UserInput>;
