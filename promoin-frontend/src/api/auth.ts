import { http } from "./client";
import type { Session, User } from "./types";

export const authApi = {
  register: (body: { name: string; email: string; password: string }) => http.post<{ data: Session }>("/auth/register", body).then((r) => r.data),
  login: (body: { email: string; password: string }) => http.post<{ data: Session }>("/auth/login", body).then((r) => r.data),
  google: (idToken: string) => http.post<{ data: Session }>("/auth/google", { idToken }).then((r) => r.data),
  me: () => http.get<{ data: User }>("/me").then((r) => r.data),
};
