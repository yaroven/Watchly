import { createOperation } from "@shared/api/client";
import { FeatureFlags } from "../schemas/feature-flags";

const FeatureFlagService = {
  getAll: createOperation(async (client): Promise<Partial<FeatureFlags>> => {
    const { data } = await client.get<Partial<FeatureFlags>>("/feature-flags");
    return data;
  }),
};

export default FeatureFlagService;
