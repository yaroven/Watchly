import { RawObjectKind } from "@services/s3/enums/raw-object-kind.enum";
import { ImageKind } from "../enums/image-kind.enum";
import { ImageProfile } from "../image.types";

export interface ImageTarget {
  profile: ImageProfile;
  rawKind: RawObjectKind;
  label: string;
  processedKey(ownerId: string, version: string): string;
}

export const IMAGE_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const POSTER_ASPECT = { width: 600, height: 900 } as const;

export const IMAGE_TARGETS: Record<ImageKind, ImageTarget> = {
  [ImageKind.TITLE_POSTER]: {
    profile: {
      ...POSTER_ASPECT,
      format: "webp",
      quality: 82,
      contentType: "image/webp",
      maxUploadBytes: 15 * 1024 * 1024,
      allowedUploadTypes: IMAGE_UPLOAD_TYPES,
    },
    rawKind: RawObjectKind.TITLE_POSTER,
    label: "Title",
    processedKey: (ownerId, version) => `posters/titles/${ownerId}/${version}.webp`,
  },
  [ImageKind.SEASON_POSTER]: {
    profile: {
      ...POSTER_ASPECT,
      format: "webp",
      quality: 82,
      contentType: "image/webp",
      maxUploadBytes: 15 * 1024 * 1024,
      allowedUploadTypes: IMAGE_UPLOAD_TYPES,
    },
    rawKind: RawObjectKind.SEASON_POSTER,
    label: "Season",
    processedKey: (ownerId, version) => `posters/seasons/${ownerId}/${version}.webp`,
  },
  [ImageKind.ARTIST_PHOTO]: {
    profile: {
      width: 400,
      height: 600,
      format: "webp",
      quality: 82,
      contentType: "image/webp",
      maxUploadBytes: 10 * 1024 * 1024,
      allowedUploadTypes: IMAGE_UPLOAD_TYPES,
    },
    rawKind: RawObjectKind.ARTIST_PHOTO,
    label: "Artist",
    processedKey: (ownerId, version) => `posters/artists/${ownerId}/${version}.webp`,
  },
  [ImageKind.USER_AVATAR]: {
    profile: {
      width: 256,
      height: 256,
      format: "webp",
      quality: 80,
      contentType: "image/webp",
      maxUploadBytes: 10 * 1024 * 1024,
      allowedUploadTypes: IMAGE_UPLOAD_TYPES,
    },
    rawKind: RawObjectKind.USER_AVATAR,
    label: "User",
    processedKey: (ownerId, version) => `avatars/${ownerId}/${version}.webp`,
  },
};

export function imageProfile(kind: ImageKind): ImageProfile {
  return IMAGE_TARGETS[kind].profile;
}
