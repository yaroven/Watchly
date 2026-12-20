import type { TitleEngagement } from "@/features/title-engagement/schemas/title-engagement";
import { catalogueCopies } from "@/features/title/api/catalogue-copies";
import createMutationHook from "@shared/api/createMutationHook";
import { UseMutationOptions } from "@tanstack/react-query";
import WatchlistService from "./watchlist.service";

export const useSetTitleWatchlist = (
  titleId: string,
  options?: Omit<UseMutationOptions<TitleEngagement, Error, boolean>, "mutationFn">,
) => {
  const useSet = createMutationHook({
    mutationFn: (next: boolean) => (next ? WatchlistService.add(titleId) : WatchlistService.remove(titleId)),
    getInvalidateKeys: () => catalogueCopies.titleEngagement(titleId),
  });
  return useSet(options);
};
