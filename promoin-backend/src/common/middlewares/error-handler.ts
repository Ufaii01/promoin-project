import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "../errors/http-error";

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ message: `Endpoint ${req.method} ${req.path} tidak ditemukan`, details: null });
};

function prismaCode(err: unknown): string | undefined {
  if (typeof err === "object" && err && "code" in err && typeof err.code === "string" && err.code.startsWith("P")) {
    return err.code;
  }
  return undefined;
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, details: err.details ?? null });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      message: "Input tidak valid",
      details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
    return;
  }
  // Body JSON rusak dari express.json()
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ message: "Body JSON tidak valid", details: null });
    return;
  }
  const code = prismaCode(err);
  if (code === "P2002") {
    res.status(409).json({ message: "Data sudah ada", details: null });
    return;
  }
  if (code === "P2025") {
    res.status(404).json({ message: "Data tidak ditemukan", details: null });
    return;
  }
  console.error(err);
  res.status(500).json({ message: "Terjadi kesalahan di server", details: null });
};
