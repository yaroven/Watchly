import { BadRequestException } from "@nestjs/common";
import { CastCreditInput } from "../title-cast.types";

export default function assertEachArtistOnce(credits: CastCreditInput[]): void {
  const ids = credits.map((credit) => credit.artistId);
  if (new Set(ids).size === ids.length) return;

  const repeated = new Set(ids.filter((id, index) => ids.indexOf(id) !== index));

  throw new BadRequestException(
    `Each artist can be credited once per title: ${[...repeated].join(", ")}`,
  );
}
