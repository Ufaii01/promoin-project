import { OAuth2Client } from "google-auth-library";
import { env } from "./env";

export interface GoogleProfile {
  googleId: string;
  email: string;
  emailVerified: boolean;
  name: string;
}

let client: OAuth2Client | undefined;

/** Memverifikasi ID token dari tombol "Masuk dengan Google". null jika token tidak valid. */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleProfile | null> {
  const clientId = env().GOOGLE_CLIENT_ID;
  client ??= new OAuth2Client(clientId);
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: clientId });
    const p = ticket.getPayload();
    if (!p?.sub || !p.email) return null;
    return { googleId: p.sub, email: p.email, emailVerified: p.email_verified === true, name: p.name || p.email.split("@")[0]! };
  } catch {
    return null;
  }
}

export const isGoogleConfigured = () => env().GOOGLE_CLIENT_ID.length > 0;
