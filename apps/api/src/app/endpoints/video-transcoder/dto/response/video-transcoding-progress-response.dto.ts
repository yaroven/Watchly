import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { VideoTranscodingProgress } from "../../../../../models/video-transcoding-progress.model";

export class VideoTranscodingProgressResponseDto implements VideoTranscodingProgress {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  progressPercentage: number;

  @ApiPropertyOptional({ format: "uuid" })
  titleId: string | null;

  @ApiPropertyOptional({ format: "uuid" })
  episodeId: string | null;
}
