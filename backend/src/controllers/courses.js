import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "../config/database.js";
import { courseById, publicCourse } from "../models/store.js";
import { HttpError, validate } from "../utils/errors.js";
import { audit } from "./portal.js";
const safeUrl = z
  .string()
  .max(1000)
  .refine((v) => {
    try {
      return (
        v === "/api/resources/guia-territorio.pdf" ||
        new URL(v).protocol === "https:"
      );
    } catch {
      return false;
    }
  }, "Usa un enlace HTTPS");
const lesson = z
  .object({
    id: z.string().uuid(),
    title: z.string().trim().min(3).max(120),
    type: z.enum(["text", "pdf", "video"]),
    content: z.string().trim().min(20).max(20000),
    url: safeUrl.optional(),
  })
  .refine((l) => l.type === "text" || !!l.url, "PDF y video requieren URL");
const question = z.object({
  id: z.string().uuid(),
  prompt: z.string().min(10).max(500),
  options: z.array(z.string().min(1).max(300)).length(4),
  answer: z.number().int().min(0).max(3),
  explanation: z.string().min(5).max(1000),
});
export const courseSchema = z
  .object({
    title: z.string().trim().min(5).max(120),
    description: z.string().trim().min(30).max(3000),
    category: z.enum(["Ambiente", "Ciudadanía", "Pensamiento crítico"]),
    level: z.enum(["Inicial", "Intermedio"]),
    duration: z.number().int().min(10).max(10000),
    published: z.boolean(),
    lessons: z.array(lesson).min(1).max(40),
    questions: z.array(question).min(1).max(30),
  })
  .strict()
  .refine(
    (c) =>
      new Set(c.lessons.map((l) => l.id)).size === c.lessons.length &&
      new Set(c.questions.map((q) => q.id)).size === c.questions.length,
    "Identificadores duplicados",
  );
export function requireCourse(req) {
  if (!z.string().uuid().safeParse(req.params.id).success)
    throw new HttpError(400, "Identificador de curso mal formado.");
  const c = courseById(req.params.id);
  if (!c || (!c.published && req.user?.role !== "admin"))
    throw new HttpError(404, "Curso no encontrado.");
  return c;
}
export function list(req, res) {
  const rows = db
    .prepare(
      req.user?.role === "admin"
        ? "SELECT id FROM courses ORDER BY createdAt DESC"
        : "SELECT id FROM courses WHERE published=1 ORDER BY createdAt DESC",
    )
    .all();
  res.json({
    courses: rows.map((r) =>
      publicCourse(courseById(r.id), req.user?.role === "admin"),
    ),
  });
}
export function detail(req, res) {
  res.json({
    course: publicCourse(requireCourse(req), req.user?.role === "admin"),
  });
}
export function create(req, res) {
  const c = validate(courseSchema, req.body);
  const id = randomUUID();
  db.prepare("INSERT INTO courses VALUES(?,?,?,?,?,?,?,?,?,?)").run(
    id,
    c.title,
    c.description,
    c.category,
    c.level,
    c.duration,
    +c.published,
    JSON.stringify(c.lessons),
    JSON.stringify(c.questions),
    new Date().toISOString(),
  );
  res.status(201).json({ course: courseById(id) });
  audit(req, "Crear curso", id);
}
export function update(req, res) {
  const old = requireCourse(req);
  const c = validate(courseSchema, req.body);
  db.prepare(
    "UPDATE courses SET title=?,description=?,category=?,level=?,duration=?,published=?,lessons=?,questions=? WHERE id=?",
  ).run(
    c.title,
    c.description,
    c.category,
    c.level,
    c.duration,
    +c.published,
    JSON.stringify(c.lessons),
    JSON.stringify(c.questions),
    old.id,
  );
  db.prepare(
    "UPDATE enrollments SET completed='[]',score=NULL,certificateId=NULL,completedAt=NULL WHERE courseId=?",
  ).run(old.id);
  audit(req, "Editar curso y reiniciar avance", old.id);
  res.json({
    course: courseById(old.id),
    message:
      "Curso actualizado. Se reinició su progreso para evaluar la nueva versión.",
  });
}
export function remove(req, res) {
  const c = requireCourse(req);
  db.prepare("DELETE FROM courses WHERE id=?").run(c.id);
  audit(req, "Eliminar curso", c.id);
  res.status(204).end();
}
