import { drawCertificate } from "../utils/certificate.js";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import PDFDocument from "pdfkit";
import { db } from "../config/database.js";
import { enrollment, courseById } from "../models/store.js";
import { requireCourse } from "./courses.js";
import { HttpError, validate } from "../utils/errors.js";
function enrolled(req) {
  const c = requireCourse(req);
  const e = enrollment(req.user.id, c.id);
  if (!e) throw new HttpError(403, "Inscríbete en este curso primero.");
  return { c, e };
}
export function enroll(req, res) {
  const c = requireCourse(req);
  db.prepare(
    "INSERT OR IGNORE INTO enrollments(userId,courseId) VALUES(?,?)",
  ).run(req.user.id, c.id);
  res.status(201).json({ enrollment: enrollment(req.user.id, c.id) });
}
export function mine(req, res) {
  res.json({
    enrollments: db
      .prepare("SELECT courseId FROM enrollments WHERE userId=?")
      .all(req.user.id)
      .map((x) => ({
        ...enrollment(req.user.id, x.courseId),
        title: courseById(x.courseId).title,
        total: courseById(x.courseId).lessons.length,
      })),
    contributions: db
      .prepare(
        "SELECT * FROM contributions WHERE userId=? ORDER BY createdAt DESC",
      )
      .all(req.user.id),
  });
}
export function progress(req, res) {
  const { c, e } = enrolled(req);
  const { lessonId } = validate(
    z.object({ lessonId: z.string().uuid() }).strict(),
    req.body,
  );
  if (!c.lessons.some((l) => l.id === lessonId))
    throw new HttpError(400, "La lección no pertenece al curso.");
  const completed = [...new Set([...e.completed, lessonId])];
  db.prepare(
    "UPDATE enrollments SET completed=? WHERE userId=? AND courseId=?",
  ).run(JSON.stringify(completed), req.user.id, c.id);
  res.json({ enrollment: enrollment(req.user.id, c.id) });
}
export function quiz(req, res) {
  const { c, e } = enrolled(req);
  if (e.completed.length !== c.lessons.length)
    throw new HttpError(
      403,
      "Completa todas las lecciones antes de presentar la evaluación.",
    );
  const { answers } = validate(
    z
      .object({
        answers: z
          .array(z.number().int().min(0).max(3))
          .length(c.questions.length),
      })
      .strict(),
    req.body,
  );
  const score = Math.round(
    (100 * c.questions.filter((q, i) => q.answer === answers[i]).length) /
      c.questions.length,
  );
  const best = Math.max(score, e.score ?? 0);
  const cert = best >= 70 ? e.certificateId || randomUUID() : null;
  db.prepare(
    "UPDATE enrollments SET score=?,certificateId=?,completedAt=? WHERE userId=? AND courseId=?",
  ).run(
    best,
    cert,
    cert ? e.completedAt || new Date().toISOString() : null,
    req.user.id,
    c.id,
  );
  res.json({
    score,
    best,
    passed: score >= 70,
    feedback: c.questions.map((q, i) => ({
      correct: q.answer === answers[i],
      explanation: q.explanation,
    })),
    enrollment: enrollment(req.user.id, c.id),
  });
}
export function certificate(req, res) {
  const { c, e } = enrolled(req);
  if (!e.certificateId)
    throw new HttpError(
      403,
      "Necesitas completar las lecciones y aprobar con 70 % o más.",
    );
  const doc = new PDFDocument({ layout: "landscape", size: "A4", margin: 60 });
  res
    .type("pdf")
    .set(
      "Content-Disposition",
      'attachment; filename="certificado-ecoaula.pdf"',
    );
  doc.pipe(res);
  drawCertificate(doc, req.user, c, e);
  doc.end();
}
export function getNote(req, res) {
  enrolled(req);
  res.json({
    body:
      db
        .prepare("SELECT body FROM notes WHERE userId=? AND courseId=?")
        .get(req.user.id, req.params.id)?.body || "",
  });
}
export function saveNote(req, res) {
  enrolled(req);
  const { body } = validate(
    z.object({ body: z.string().max(10000) }).strict(),
    req.body,
  );
  db.prepare(
    "INSERT INTO notes VALUES(?,?,?) ON CONFLICT(userId,courseId) DO UPDATE SET body=excluded.body",
  ).run(req.user.id, req.params.id, body);
  res.json({ message: "Notas guardadas." });
}
export function contribute(req, res) {
  const d = validate(
    z
      .object({
        amount: z.number().int().min(2000).max(1000000),
        frequency: z.enum(["once", "monthly"]),
        message: z.string().trim().max(500),
      })
      .strict(),
    req.body,
  );
  const id = randomUUID();
  db.prepare("INSERT INTO contributions VALUES(?,?,?,?,?,?)").run(
    id,
    req.user.id,
    d.amount,
    d.frequency,
    d.message,
    new Date().toISOString(),
  );
  res.status(201).json({
    id,
    message: "Intención de aporte registrada. No se ha realizado ningún cobro.",
  });
}
export function stats(req, res) {
  res.json({
    users: db
      .prepare(
        "SELECT id,name,email,role,createdAt FROM users ORDER BY createdAt DESC",
      )
      .all(),
    enrollments: db
      .prepare(
        "SELECT e.*,u.name,c.title FROM enrollments e JOIN users u ON u.id=e.userId JOIN courses c ON c.id=e.courseId",
      )
      .all()
      .map((e) => ({ ...e, completed: JSON.parse(e.completed) })),
    contributions: db
      .prepare(
        "SELECT c.*,u.name FROM contributions c JOIN users u ON u.id=c.userId ORDER BY createdAt DESC",
      )
      .all(),
  });
}
