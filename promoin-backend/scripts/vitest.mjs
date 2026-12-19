// Menjalankan Vitest dari folder dengan huruf drive besar.
// Di Windows, terminal yang dibuka di "d:\..." (huruf kecil) membuat Vitest memuat dirinya dua kali
// dan semua tes gagal dengan "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const upperDrive = (p) => p.replace(/^[a-z]:/, (d) => d.toUpperCase());
const root = upperDrive(fileURLToPath(new URL("..", import.meta.url)));
const bin = upperDrive(fileURLToPath(new URL("../node_modules/vitest/vitest.mjs", import.meta.url)));

const result = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd: root, stdio: "inherit" });
process.exit(result.status ?? 1);
