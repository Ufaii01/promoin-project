import "dotenv/config";
import { createApp } from "./app";
import { env } from "./lib/env";

const { PORT } = env();

createApp().listen(PORT, () => {
  console.log(`Promoin API jalan di http://localhost:${PORT}`);
});
