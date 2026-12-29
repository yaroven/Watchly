import { Injectable } from "@nestjs/common";
import { UserTokenPurpose } from "@prisma/client";
import { UserTokenRepository } from "@repositories/user-token.repository";
import { createHash, randomBytes } from "node:crypto";

const TOKEN_BYTES = 32;

export const hashUserToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

@Injectable()
export class UserTokenService {
  constructor(private readonly userTokenRepository: UserTokenRepository) {}

  async issue(userId: string, purpose: UserTokenPurpose, ttlMs: number): Promise<string> {
    const token = randomBytes(TOKEN_BYTES).toString("base64url");

    await this.userTokenRepository.create({
      userId,
      purpose,
      tokenHash: hashUserToken(token),
      expiresAt: new Date(Date.now() + ttlMs),
    });

    return token;
  }

  deleteExpired(): Promise<number> {
    return this.userTokenRepository.deleteExpired(new Date());
  }
}
