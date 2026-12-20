import { createOperation } from "@shared/api/client";
import parseResponse from "@shared/api/client/parseResponse";
import { FeatureFlags, featureFlagSnapshotSchema } from "../schemas/feature-flags";

const FeatureFlagService = {
  getAll: createOperation(async (client): Promise<Partial<FeatureFlags>> => {
    return parseResponse(featureFlagSnapshotSchema, await client.get("/feature-flags"));
  }),
};

export default FeatureFlagService;
