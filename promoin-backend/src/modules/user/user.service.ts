import { notFound } from "../../common/errors/http-error";
import { userRepository } from "./user.repository";

export const userService = {
  async me(userId: number) {
    const u = await userRepository.findProfile(userId);
    if (!u) throw notFound("Akun tidak ditemukan");
    const { passwordHash, googleId, ...rest } = u;
    return { ...rest, hasPassword: passwordHash !== null, hasGoogle: googleId !== null };
  },
};
