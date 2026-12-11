export interface SyncExternalRatingsResult {
  total: number;
  synced: number;
}

export interface TitleToSync {
  id: string;
  name: string;
  releaseDate: Date;
  externalIds: { externalId: string }[];
}
