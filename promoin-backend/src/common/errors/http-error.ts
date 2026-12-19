export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (message = "Input tidak valid", details?: unknown) =>
  new HttpError(400, message, details);
export const unauthorized = (message = "Silakan masuk terlebih dahulu") => new HttpError(401, message);
export const forbidden = (message = "Kamu tidak punya akses") => new HttpError(403, message);
export const notFound = (message = "Data tidak ditemukan") => new HttpError(404, message);
export const conflict = (message = "Data sudah ada", details?: unknown) => new HttpError(409, message, details);
export const notImplemented = (message = "Fitur ini belum dibuat") => new HttpError(501, message);
