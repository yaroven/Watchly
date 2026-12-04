import { Role } from "@prisma/client";

export class Actor {
  constructor(
    readonly id: string,
    readonly role: Role,
  ) {}

  isAdmin(): boolean {
    return this.role === Role.ADMIN;
  }
}
