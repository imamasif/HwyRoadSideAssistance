import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { seedDatabaseIfEmpty } from "./seed/seedData.js";

async function start() {
  await connectDatabase(env.mongoUri);
  const seedResult = await seedDatabaseIfEmpty();
  console.log(`[HwyRoadSideAssistance] MongoDB connected (${env.mongoUri}) | seed=${seedResult.seeded}`);

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[HwyRoadSideAssistance] API & Portal listening at http://127.0.0.1:${env.port}`);
  });
}

start().catch((err) => {
  console.error("[HwyRoadSideAssistance] Failed to start server:", err);
  process.exit(1);
});
