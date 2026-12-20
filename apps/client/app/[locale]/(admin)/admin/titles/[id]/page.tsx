import type { Season } from "@features/season";
import { SeasonService } from "@features/season";
import { TitleDetails, TitleService, TitleType } from "@features/title";
import { notFoundIfMissing } from "@shared/api/not-found";
import { BASE_CONTENT_LOCALE } from "@shared/lib/content-locale";
import { BaseContentScope } from "@shared/lib/content-locale-scope";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  let title: Awaited<ReturnType<typeof TitleService.getById>>;
  let seasons: Season[] = [];

  try {
    title = await TitleService.getById(id, BASE_CONTENT_LOCALE);
    if (title.type === TitleType.SERIES) seasons = await SeasonService.getAll(id, BASE_CONTENT_LOCALE);
  } catch (error) {
    return notFoundIfMissing(error);
  }

  return (
    <BaseContentScope>
      <TitleDetails title={title} initialSeasons={seasons} />
    </BaseContentScope>
  );
}
