const path = require("node:path");
const { NestFactory } = require("@nestjs/core");

const ROOTS = [
  ["dist/src/app/app.module.js", "AppModule"],
  ["dist/src/worker/worker.module.js", "WorkerModule"],
  ["dist/src/worker/email-worker.module.js", "EmailWorkerModule"],
];

async function check([file, name]) {
  try {
    const rootModule = require(path.resolve(__dirname, "..", file))[name];
    const context = await NestFactory.createApplicationContext(rootModule, {
      preview: true,
      logger: false,
      abortOnError: false,
    });
    await context.close();
    console.log(`${name}: the module graph resolves`);
    return true;
  } catch (error) {
    console.error(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

(async () => {
  const results = [];
  for (const root of ROOTS) results.push(await check(root));
  process.exit(results.every(Boolean) ? 0 : 1);
})();
