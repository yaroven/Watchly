import assertReferenced from "../../../common/utils/assert-referenced.util";
import { GenreExistenceClient } from "./assert-genre-exists.util";

export default function assertGenresExist(
  client: GenreExistenceClient,
  ids: string[] | undefined,
): Promise<void> {
  return assertReferenced(client.genre, ids, "Genres");
}
