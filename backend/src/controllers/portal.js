import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "../config/database.js";
import { userById } from "../models/store.js";
import { HttpError, validate } from "../utils/errors.js";

export function audit(req, action, targetId) {
  db.prepare("INSERT INTO audit VALUES(?,?,?,?,?)").run(
    randomUUID(),
    req.user.id,
    action,
    targetId,
    new Date().toISOString(),
  );
}
export function profile(req, res) {
  const d = validate(
    z
      .object({
        name: z.string().trim().min(2).max(80),
        username: z
          .string()
          .trim()
          .toLowerCase()
          .regex(/^[a-z0-9_]{3,24}$/),
        bio: z.string().trim().max(300),
        avatar: z.enum(["🌱", "🌻", "🌳", "🦋", "🐝", "🌎", "🍄", "🐢"]),
        theme: z.enum(["green", "sky", "purple"]),
      })
      .strict(),
    req.body,
  );
  const used = db
    .prepare("SELECT userId FROM profiles WHERE username=? COLLATE NOCASE")
    .get(d.username);
  if (used && used.userId !== req.user.id)
    throw new HttpError(409, "Ese nombre de usuario ya está ocupado.");
  db.exec("BEGIN");
  try {
    db.prepare("UPDATE users SET name=? WHERE id=?").run(d.name, req.user.id);
    db.prepare(
      "INSERT INTO profiles(userId,username,bio,avatar,theme) VALUES(?,?,?,?,?) ON CONFLICT(userId) DO UPDATE SET username=excluded.username,bio=excluded.bio,avatar=excluded.avatar,theme=excluded.theme",
    ).run(req.user.id, d.username, d.bio, d.avatar, d.theme);
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  res.json({ user: userById(req.user.id) });
}
export function users(req, res) {
  res.json({
    users: db
      .prepare("SELECT id FROM users ORDER BY createdAt DESC")
      .all()
      .map((u) => userById(u.id)),
  });
}
export function manageUser(req, res) {
  const d = validate(
    z
      .object({ role: z.enum(["admin", "student"]), active: z.boolean() })
      .strict(),
    req.body,
  );
  const target = userById(req.params.id);
  if (!target) throw new HttpError(404, "Persona no encontrada.");
  if (target.id === req.user.id && (d.role !== "admin" || !d.active))
    throw new HttpError(
      400,
      "No puedes quitarte tus propios permisos ni suspender tu cuenta.",
    );
  if (
    target.role === "admin" &&
    target.active &&
    (d.role !== "admin" || !d.active)
  ) {
    const count = db
      .prepare(
        "SELECT COUNT(*) n FROM users u LEFT JOIN profiles p ON p.userId=u.id WHERE u.role='admin' AND COALESCE(p.active,1)=1",
      )
      .get().n;
    if (count <= 1)
      throw new HttpError(409, "Debe quedar al menos un administrador activo.");
  }
  db.prepare("UPDATE users SET role=? WHERE id=?").run(d.role, target.id);
  db.prepare(
    "INSERT INTO profiles(userId,active) VALUES(?,?) ON CONFLICT(userId) DO UPDATE SET active=excluded.active",
  ).run(target.id, Number(d.active));
  db.prepare("DELETE FROM sessions WHERE userId=?").run(target.id);
  audit(
    req,
    `Cuenta: rol ${d.role}, ${d.active ? "activa" : "suspendida"}`,
    target.id,
  );
  res.json({ user: userById(target.id) });
}
export function announcements(req, res) {
  const rows =
    req.user.role === "admin"
      ? db
          .prepare(
            "SELECT a.*,u.name author FROM announcements a JOIN users u ON u.id=a.authorId ORDER BY a.createdAt DESC",
          )
          .all()
      : db
          .prepare(
            "SELECT a.*,u.name author FROM announcements a JOIN users u ON u.id=a.authorId WHERE a.published=1 AND (a.courseId IS NULL OR EXISTS(SELECT 1 FROM enrollments e JOIN courses c ON c.id=e.courseId WHERE e.userId=? AND e.courseId=a.courseId AND c.published=1)) ORDER BY a.createdAt DESC",
          )
          .all(req.user.id);
  res.json({ announcements: rows });
}
const announcementSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    body: z.string().trim().min(5).max(4000),
    courseId: z.string().uuid().nullable(),
    published: z.boolean(),
  })
  .strict();
export function saveAnnouncement(req, res) {
  const d = validate(announcementSchema, req.body);
  if (
    d.courseId &&
    !db.prepare("SELECT id FROM courses WHERE id=?").get(d.courseId)
  )
    throw new HttpError(404, "Curso no encontrado.");
  const id = req.params.id || randomUUID();
  if (req.params.id) {
    if (!db.prepare("SELECT id FROM announcements WHERE id=?").get(id))
      throw new HttpError(404, "Aviso no encontrado.");
    db.prepare(
      "UPDATE announcements SET title=?,body=?,courseId=?,published=? WHERE id=?",
    ).run(d.title, d.body, d.courseId, Number(d.published), id);
  } else
    db.prepare("INSERT INTO announcements VALUES(?,?,?,?,?,?,?)").run(
      id,
      d.title,
      d.body,
      d.courseId,
      req.user.id,
      Number(d.published),
      new Date().toISOString(),
    );
  audit(req, "Guardar aviso", id);
  res.status(req.params.id ? 200 : 201).json({ id });
}
export function publish(req, res) {
  const { published } = validate(
    z.object({ published: z.boolean() }).strict(),
    req.body,
  );
  if (
    !db
      .prepare("UPDATE courses SET published=? WHERE id=?")
      .run(Number(published), req.params.id).changes
  )
    throw new HttpError(404, "Curso no encontrado.");
  audit(
    req,
    published ? "Publicar curso" : "Retirar curso del catálogo",
    req.params.id,
  );
  res.json({ published });
}
export function activity(req, res) {
  res.json({
    activity: db
      .prepare(
        "SELECT a.*,u.name actor FROM audit a JOIN users u ON u.id=a.actorId ORDER BY a.createdAt DESC LIMIT 100",
      )
      .all(),
  });
}
export function report(req, res) {
  const rows = db
    .prepare(
      "SELECT u.name,u.email,c.title,e.completed,e.score,e.certificateId FROM enrollments e JOIN users u ON u.id=e.userId JOIN courses c ON c.id=e.courseId",
    )
    .all();
  const cell = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const csv = [
    ["Nombre", "Correo", "Curso", "Lecciones completas", "Nota", "Certificado"],
    ...rows.map((e) => [
      e.name,
      e.email,
      e.title,
      JSON.parse(e.completed).length,
      e.score,
      e.certificateId,
    ]),
  ]
    .map((r) => r.map(cell).join(","))
    .join("\r\n");
  res
    .type("text/csv")
    .set(
      "Content-Disposition",
      'attachment; filename="seguimiento-ecoaula.csv"',
    )
    .send("\uFEFF" + csv);
}
