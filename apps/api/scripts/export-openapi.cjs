const fs = require("node:fs");
const path = require("node:path");
const { NestFactory } = require("@nestjs/core");
const prettier = require("prettier");

const root = path.resolve(__dirname, "..");
const target = path.join(root, "openapi.json");

(async () => {
  const { AppModule } = require(path.join(root, "dist/src/app/app.module.js"));
  const { createApiDocument } = require(path.join(root, "dist/src/swagger.js"));

  const app = await NestFactory.create(AppModule, {
    preview: true,
    logger: false,
    abortOnError: false,
  });
  const document = await prettier.format(JSON.stringify(createApiDocument(app)), {
    ...(await prettier.resolveConfig(target)),
    parser: "json",
  });

  if (process.argv.includes("--check")) {
    const current = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : "";
    if (current !== document) {
      console.error("openapi.json is out of date. Run `pnpm contract` and commit the result.");
      process.exit(1);
    }
    console.log("openapi.json is up to date");
  } else {
    fs.writeFileSync(target, document);
    console.log(`Wrote ${path.relative(process.cwd(), target)}`);
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
