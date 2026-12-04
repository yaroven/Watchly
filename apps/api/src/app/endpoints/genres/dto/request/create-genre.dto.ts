import { ApiProperty } from "@nestjs/swagger";
import { GenreInput } from "@services/genre/genre.types";
import { IsString, MaxLength } from "class-validator";

export class CreateGenreDto implements GenreInput {
  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MaxLength(100)
  name: string;
}
