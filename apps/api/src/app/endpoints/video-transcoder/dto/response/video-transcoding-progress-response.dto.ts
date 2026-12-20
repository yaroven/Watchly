import { VideoTranscodingProgress } from "@models/video-transcoding-progress.model";
import { ApiProperty } from "@nestjs/swagger";

export class VideoTranscodingProgressResponseDto implements VideoTranscodingProgress {
  @ApiProperty({ format: "uuid" })
  id: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty()
  progressPercentage: number;

  @ApiProperty({ type: String, nullable: true, format: "uuid" })
  titleId: string | null;

  @ApiProperty({ type: String, nullable: true, format: "uuid" })
  episodeId: string | null;
}
