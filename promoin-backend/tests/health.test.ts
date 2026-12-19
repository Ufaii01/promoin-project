import { describe, expect, it } from "vitest";
import { api } from "./helpers";

describe("health", () => {
  it("GET /health → ok", async () => {
    const res = await api().get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /health/db → database connected", async () => {
    const res = await api().get("/health/db");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "connected" });
  });

  it("endpoint yang belum dibuat → 501", async () => {
    const res = await api().post("/promos/compare").send({});
    expect(res.status).toBe(501);
    expect(res.body).toHaveProperty("message");
  });

  it("URL tidak dikenal → 404 dengan format error", async () => {
    const res = await api().get("/tidak-ada");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: expect.any(String), details: null });
  });

  it("body JSON rusak → 400", async () => {
    const res = await api().post("/auth/login").set("Content-Type", "application/json").send("{rusak");
    expect(res.status).toBe(400);
  });
});
