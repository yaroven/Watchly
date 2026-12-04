import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { VIDEO_TRANSCODE_QUEUE_OPTIONS } from "./video-transcode-queue.options";
import { VideoTranscodeScheduler } from "./video-transcode-scheduler.service";

@Module({
  imports: [BullModule.registerQueue(VIDEO_TRANSCODE_QUEUE_OPTIONS)],
  providers: [VideoTranscodeScheduler],
  exports: [VideoTranscodeScheduler, BullModule],
})
export class VideoTranscoderModule {}
