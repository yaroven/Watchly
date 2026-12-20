import { ArtistDetail, ArtistService } from "@features/artist";
import { notFoundIfMissing } from "@shared/api/not-found";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;

  const artist = await ArtistService.getById(id).catch(notFoundIfMissing);

  return <ArtistDetail artist={artist} />;
}
