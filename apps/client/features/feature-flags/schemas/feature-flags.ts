import { z } from "zod";

const featureFlagsSchema = z.object({
  reactions: z.boolean(),
});

export const featureFlagSnapshotSchema = featureFlagsSchema.partial();

export type FeatureFlags = z.infer<typeof featureFlagsSchema>;

export type FeatureFlag = keyof FeatureFlags;
