import { User as PrismaUser, Role } from "@prisma/client";
import {
  type PresentsPublicUrls,
  ToPublicUrl,
  type WithPublicUrl,
  withPublicUrl,
} from "../common/utils/with-public-url.util";

export type PublicUser = WithPublicUrl<User, "avatar">;

export class User implements PresentsPublicUrls<PublicUser> {
  readonly id: string;
  readonly email: string;
  readonly role: Role;
  readonly createdAt: Date;
  readonly displayName: string | null;
  readonly avatarKey: string | null;

  constructor(row: Omit<PrismaUser, "password">) {
    this.id = row.id;
    this.email = row.email;
    this.role = row.role;
    this.createdAt = row.createdAt;
    this.displayName = row.displayName;
    this.avatarKey = row.avatarKey;
  }

  withPublicUrls(toUrl: ToPublicUrl): PublicUser {
    return withPublicUrl<User, "avatar">(this, "avatar", toUrl);
  }
}
