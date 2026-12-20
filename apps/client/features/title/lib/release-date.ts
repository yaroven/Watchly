import type { Title } from "../schemas/title";

export const releaseYear = ({ releaseDate }: Pick<Title, "releaseDate">): string => releaseDate.slice(0, 4);
