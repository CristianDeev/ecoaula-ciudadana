import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync, mkdirSync } from "node:fs";
const path = "backend/.env";
if (existsSync(path)) {
  console.log("backend/.env ya existe: se conserva sin cambios.");
  process.exit(0);
}
mkdirSync("backend", { recursive: true });
const admin = randomBytes(12).toString("base64url"),
  student = randomBytes(12).toString("base64url");
writeFileSync(
  path,
  `PORT=3000\nNODE_ENV=development\nAPP_ORIGIN=http://localhost:3000\nDATABASE_PATH=data/ecoaula.sqlite\nJWT_SECRET=${randomBytes(48).toString("hex")}\nSEED_ADMIN_PASSWORD=${admin}\nSEED_STUDENT_PASSWORD=${student}\n`,
  { mode: 0o600 },
);
console.log(
  "Configuración local creada. Las contraseñas únicas están en backend/.env (no se publica).",
);
