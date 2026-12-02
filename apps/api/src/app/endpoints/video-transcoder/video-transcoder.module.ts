import { Module } from "@nestjs/common";
import { VideoModule } from "../../../services/video/video.module";
import { VideoTranscoderController } from "./video-transcoder.controller";

@Module({
  imports: [VideoModule],
  controllers: [VideoTranscoderController],
})
export class VideoTranscoderEndpointModule {}
