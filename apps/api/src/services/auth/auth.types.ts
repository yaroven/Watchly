import { Role } from "@prisma/client";
export interface AuthCredentials {
  email: string;
  password: string;
}

export interface JwtPayload {
  userId: string;
  role: Role;
}
