import { ApiProperty } from "@nestjs/swagger";
import { ExternalRatingSource } from "@prisma/client";
import { ExternalRating } from "../../../../../models/external-rating.model";

export class ExternalRatingResponseDto implements ExternalRating {
  @ApiProperty({ enum: ExternalRatingSource })
  source: ExternalRatingSource;

  @ApiProperty()
  rating: number;

  @ApiProperty({ nullable: true, description: "Not every source reports a vote count" })
  votesCount: number | null;
}
