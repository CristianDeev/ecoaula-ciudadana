import jwt from "jsonwebtoken";
import { db } from "../config/database.js";
import { userById } from "../models/store.js";
import { HttpError } from "../utils/errors.js";
export const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32 || secret.startsWith("replace-"))
  throw new Error(
    "Configura JWT_SECRET aleatorio de al menos 32 caracteres en backend/.env",
  );
export function optionalAuth(req, res, next) {
  const token =
    req.cookies.session || req.get("Authorization")?.replace(/^Bearer /, "");
  if (token) {
    try {
      const p = jwt.verify(token, secret, { algorithms: ["HS256"] });
      const s = db
        .prepare("SELECT * FROM sessions WHERE id=? AND expiresAt>?")
        .get(p.jti, Date.now());
      if (s && s.userId === p.sub) {
        req.user = userById(p.sub);
        if (!req.user?.active) req.user = null;
        req.sessionId = p.jti;
      }
    } catch {}
  }
  next();
}
export function auth(req, res, next) {
  if (!req.user)
    throw new HttpError(
      401,
      "Inicia sesión para continuar. Tu sesión puede haber expirado.",
    );
  next();
}
export function admin(req, res, next) {
  if (req.user.role !== "admin")
    throw new HttpError(403, "Esta acción requiere el rol de administrador.");
  next();
}
export function sameOrigin(req, res, next) {
  const origin = req.get("Origin");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    origin &&
    origin !== (process.env.APP_ORIGIN || "http://localhost:3000")
  )
    throw new HttpError(403, "Origen de la petición no permitido.");
  next();
}
