import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "../config/database.js";
import { userById } from "../models/store.js";
import { secret } from "../middlewares/auth.js";
import { HttpError, validate } from "../utils/errors.js";
const credentials = z.object({
  email: z
    .string()
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(10)
    .max(72)
    .refine(
      (v) => Buffer.byteLength(v, "utf8") <= 72,
      "La contraseña excede 72 bytes UTF-8",
    ),
});
function session(req, res, id) {
  db.prepare("DELETE FROM sessions WHERE expiresAt<=?").run(Date.now());
  const jti = randomUUID();
  db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
    jti,
    id,
    Date.now() + 7200000,
  );
  const token = jwt.sign({}, secret, {
    subject: id,
    jwtid: jti,
    expiresIn: "2h",
    algorithm: "HS256",
  });
  res.cookie("session", token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7200000,
    path: "/",
  });
  return userById(id);
}
export async function register(req, res) {
  const d = validate(
    credentials.extend({ name: z.string().trim().min(2).max(80) }).strict(),
    req.body,
  );
  if (db.prepare("SELECT id FROM users WHERE email=?").get(d.email))
    throw new HttpError(409, "El correo ya está registrado.");
  const id = randomUUID();
  const hash = await bcrypt.hash(d.password, 12);
  db.prepare("INSERT INTO users VALUES(?,?,?,?,?,?)").run(
    id,
    d.name,
    d.email,
    hash,
    "student",
    new Date().toISOString(),
  );
  res.status(201).json({ user: session(req, res, id) });
}
export async function login(req, res) {
  const d = validate(credentials, req.body);
  const u = db.prepare("SELECT * FROM users WHERE email=?").get(d.email);
  const ok = await bcrypt.compare(
    d.password,
    u?.password ||
      "$2b$12$ivYmCnSB6QP7CUyTBMh8I.0wp0kIq0Zvj0IP6KoZ3.ZQON6Yc3Tmm",
  );
  if (!u || !ok) throw new HttpError(401, "Credenciales inválidas.");
  if (!userById(u.id).active)
    throw new HttpError(
      403,
      "Tu cuenta está suspendida. Contacta al administrador del aula.",
    );
  res.json({ user: session(req, res, u.id) });
}
export function logout(req, res) {
  db.prepare("DELETE FROM sessions WHERE id=?").run(req.sessionId);
  res.clearCookie("session", { path: "/" }).status(204).end();
}
