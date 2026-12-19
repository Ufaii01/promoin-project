import "dotenv/config";
import { createApp } from "./app";
import { startNotificationJobs } from "./jobs/notification.jobs";
import { env } from "./lib/env";

const { PORT } = env();

startNotificationJobs();

createApp().listen(PORT, () => {
  console.log(`Promoin API jalan di http://localhost:${PORT}`);
});
