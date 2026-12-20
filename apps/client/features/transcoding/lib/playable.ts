import TranscodingStatus from "@/types/transcoding-status";

export const isPlayable = (item: { transcodingStatus: TranscodingStatus }): boolean =>
  item.transcodingStatus === TranscodingStatus.COMPLETED;
