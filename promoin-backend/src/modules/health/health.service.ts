import { healthRepository } from "./health.repository";

export const healthService = {
  status() {
    return { status: "ok", uptime: Math.round(process.uptime()), time: new Date().toISOString() };
  },

  async database() {
    try {
      await healthRepository.ping();
      return { ok: true as const, body: { status: "ok", database: "connected" } };
    } catch {
      return { ok: false as const, body: { status: "error", database: "disconnected" } };
    }
  },
};
