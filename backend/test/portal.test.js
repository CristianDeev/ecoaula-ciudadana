import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
import bcrypt from "bcryptjs";
process.env.DATABASE_PATH = ":memory:";
process.env.JWT_SECRET = "portal-test-secret-only-at-least-32-characters";
const { app } = await import("../src/app.js");
const { db } = await import("../src/config/database.js");
after(() => db.close());
const password = "PortalTesting2026!";
const admin = request.agent(app),
  student = request.agent(app),
  other = request.agent(app);
let adminId, studentId, otherId, courseId, noticeId;
test("perfiles: identidad propia, usuario único y permisos protegidos", async () => {
  for (const [client, email, name] of [
    [admin, "admin@portal.test", "Admin"],
    [student, "student@portal.test", "Estudiante"],
    [other, "other@portal.test", "Otra persona"],
  ]) {
    const r = await client
      .post("/api/auth/register")
      .send({ name, email, password })
      .expect(201);
    if (client === admin) {
      adminId = r.body.user.id;
      db.prepare("UPDATE users SET role='admin' WHERE id=?").run(adminId);
    } else if (client === student) studentId = r.body.user.id;
    else otherId = r.body.user.id;
  }
  const data = {
    name: "Cristian de prueba",
    username: "cristian_verde",
    bio: "Quiero cuidar el agua.",
    avatar: "🐢",
    theme: "sky",
  };
  const r = await student.put("/api/auth/profile").send(data).expect(200);
  assert.equal(r.body.user.username, "cristian_verde");
  assert.equal(r.body.user.role, "student");
  assert.equal((await student.get("/api/auth/me")).body.user.avatar, "🐢");
  await student
    .put("/api/auth/profile")
    .send({ ...data, role: "admin" })
    .expect(400);
  await other
    .put("/api/auth/profile")
    .send({ ...data, username: "CRISTIAN_VERDE" })
    .expect(409);
  await student
    .put("/api/auth/profile")
    .send({ ...data, username: "<script>" })
    .expect(400);
  for (const path of ["/admin/users", "/admin/activity", "/admin/report.csv"])
    await student.get("/api" + path).expect(403);
  await student
    .patch("/api/admin/users/" + otherId)
    .send({ role: "admin", active: true })
    .expect(403);
  await student.post("/api/admin/announcements").send({}).expect(403);
});
test("avisos: borradores privados, destinatarios inscritos y edición", async () => {
  courseId = randomUUID();
  db.prepare("INSERT INTO courses VALUES(?,?,?,?,?,?,?,?,?,?)").run(
    courseId,
    "Curso del tablón",
    "Descripción de prueba suficiente",
    "Ambiente",
    "Inicial",
    60,
    1,
    "[]",
    "[]",
    new Date().toISOString(),
  );
  const a = {
    title: "Solo este curso",
    body: "Orientación para personas inscritas.",
    courseId,
    published: true,
  };
  noticeId = (await admin.post("/api/admin/announcements").send(a).expect(201))
    .body.id;
  await admin
    .post("/api/admin/announcements")
    .send({
      title: "Borrador interno",
      body: "No debe aparecer aún.",
      courseId: null,
      published: false,
    })
    .expect(201);
  assert.equal(
    (await student.get("/api/announcements")).body.announcements.length,
    0,
  );
  await student.post("/api/courses/" + courseId + "/enroll").expect(201);
  assert.equal(
    (await student.get("/api/announcements")).body.announcements.length,
    1,
  );
  assert.equal(
    (await other.get("/api/announcements")).body.announcements.length,
    0,
  );
  await student
    .put("/api/admin/announcements/" + noticeId)
    .send(a)
    .expect(403);
  await admin
    .put("/api/admin/announcements/" + noticeId)
    .send({ ...a, published: false })
    .expect(200);
  assert.equal(
    (await student.get("/api/announcements")).body.announcements.length,
    0,
  );
});
test("administración: publicación conserva avance, CSV y auditoría", async () => {
  db.prepare(
    "UPDATE enrollments SET completed=? WHERE userId=? AND courseId=?",
  ).run('["leccion-completa"]', studentId, courseId);
  await student
    .patch("/api/admin/courses/" + courseId + "/publication")
    .send({ published: false })
    .expect(403);
  await admin
    .patch("/api/admin/courses/" + courseId + "/publication")
    .send({ published: false })
    .expect(200);
  assert.equal(
    db
      .prepare(
        "SELECT completed FROM enrollments WHERE userId=? AND courseId=?",
      )
      .get(studentId, courseId).completed,
    '["leccion-completa"]',
  );
  await student.get("/api/courses/" + courseId).expect(404);
  const csv = await admin.get("/api/admin/report.csv").expect(200);
  assert.match(csv.text, /Cristian de prueba/);
  assert.match(csv.headers["content-type"], /text\/csv/);
  assert.ok((await admin.get("/api/admin/activity")).body.activity.length >= 3);
});
test("cuentas: suspensión revoca acceso, reactivación y protección de administrador", async () => {
  await admin
    .patch("/api/admin/users/" + adminId)
    .send({ role: "student", active: false })
    .expect(400);
  await admin
    .patch("/api/admin/users/" + studentId)
    .send({ role: "student", active: false })
    .expect(200);
  await student.get("/api/auth/me").expect(401);
  await student
    .post("/api/auth/login")
    .send({ email: "student@portal.test", password })
    .expect(403);
  await admin
    .patch("/api/admin/users/" + studentId)
    .send({ role: "student", active: true })
    .expect(200);
  await student
    .post("/api/auth/login")
    .send({ email: "student@portal.test", password })
    .expect(200);
  await admin
    .patch("/api/admin/users/" + otherId)
    .send({ role: "admin", active: true })
    .expect(200);
  await other.get("/api/auth/me").expect(401);
  await other
    .post("/api/auth/login")
    .send({ email: "other@portal.test", password })
    .expect(200);
  await other.get("/api/admin/users").expect(200);
});
