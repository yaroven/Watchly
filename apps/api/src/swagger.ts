import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from "@nestjs/swagger";

export function createApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle("Watchly API")
    .setDescription("Titles, seasons, episodes, and video transcoding pipeline")
    .setVersion("1.0")
    .build();

  return SwaggerModule.createDocument(app, config);
}
