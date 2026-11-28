import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import request from "supertest";
process.env.DATABASE_PATH = ":memory:";
process.env.JWT_SECRET = "test-secret-only-never-for-production-123456789";
const { app } = await import("../src/app.js");
const { db } = await import("../src/config/database.js");
const { courseById } = await import("../src/models/store.js");
const bcrypt = (await import("bcryptjs")).default;
const adminId = randomUUID();
db.prepare("INSERT INTO users VALUES(?,?,?,?,?,?)").run(
  adminId,
  "Admin",
  "admin@test.local",
  await bcrypt.hash("TestPassword123!", 4),
  "admin",
  new Date().toISOString(),
);
after(() => db.close());
const admin = request.agent(app),
  student = request.agent(app),
  other = request.agent(app);
let id,
  lessonId = randomUUID(),
  questionId = randomUUID(),
  stolenCookie;
const course = {
  title: "Curso ambiental de prueba",
  description:
    "Una descripción suficientemente larga para validar el curso y su contenido.",
  category: "Ambiente",
  level: "Inicial",
  duration: 60,
  published: true,
  lessons: [
    {
      id: lessonId,
      title: "Lección de ejemplo",
      type: "text",
      content:
        "Contenido educativo suficientemente extenso para realizar una prueba.",
    },
  ],
  questions: [
    {
      id: questionId,
      prompt: "¿Cuál es una acción responsable?",
      options: ["Verificar", "Desinformar", "Contaminar", "Ignorar"],
      answer: 0,
      explanation:
        "Verificar la información permite tomar decisiones informadas.",
    },
  ],
};
test("401 sin sesión y 403 por origen externo", async () => {
  await request(app).get("/api/auth/me").expect(401);
  await request(app)
    .post("/api/auth/register")
    .set("Origin", "https://evil.example")
    .send({})
    .expect(403);
});
test("registro valida, evita escalamiento y almacena hash", async () => {
  await student
    .post("/api/auth/register")
    .send({
      name: "Ana",
      email: "ana@test.local",
      password: "TestPassword123!",
      role: "admin",
    })
    .expect(400);
  const r = await student
    .post("/api/auth/register")
    .send({
      name: "Ana",
      email: "ana@test.local",
      password: "TestPassword123!",
    })
    .expect(201);
  assert.equal(r.body.user.role, "student");
  assert.ok(r.headers["set-cookie"][0].includes("HttpOnly"));
  assert.ok(r.headers["set-cookie"][0].includes("SameSite=Strict"));
  stolenCookie = r.headers["set-cookie"][0].split(";")[0];
  const stored = db
    .prepare("SELECT password FROM users WHERE email=?")
    .get("ana@test.local");
  assert.notEqual(stored.password, "TestPassword123!");
  await other
    .post("/api/auth/register")
    .send({
      name: "Otra persona",
      email: "other@test.local",
      password: "TestPassword123!",
    })
    .expect(201);
  await student
    .post("/api/auth/register")
    .send({
      name: "Ana",
      email: "ana@test.local",
      password: "TestPassword123!",
    })
    .expect(409);
});
test("login genérico y perfil sin hash", async () => {
  await request(app)
    .post("/api/auth/login")
    .send({ email: "no@test.local", password: "TestPassword123!" })
    .expect(401);
  await admin
    .post("/api/auth/login")
    .send({ email: "admin@test.local", password: "TestPassword123!" })
    .expect(200);
  const me = await student.get("/api/auth/me").expect(200);
  assert.equal(me.body.user.password, undefined);
});
test("CRUD protegido, validación y códigos coherentes", async () => {
  await request(app).post("/api/courses").send(course).expect(401);
  await student.post("/api/courses").send(course).expect(403);
  await admin
    .post("/api/courses")
    .send({ ...course, duration: -1 })
    .expect(400);
  const r = await admin.post("/api/courses").send(course).expect(201);
  id = r.body.course.id;
  const publicList = await student.get("/api/courses").expect(200);
  assert.equal(publicList.body.courses[0].questions[0].answer, undefined);
  assert.equal(publicList.body.courses[0].questions[0].explanation, undefined);
  await request(app).get("/api/courses/bad").expect(400);
  await request(app)
    .get("/api/courses/" + randomUUID())
    .expect(404);
  await student
    .put("/api/courses/" + id)
    .send(course)
    .expect(403);
  await student.delete("/api/courses/" + id).expect(403);
});
test("aprendizaje exige inscripción y lecciones; impide progreso ajeno", async () => {
  await student
    .post(`/api/courses/${id}/quiz`)
    .send({ answers: [0] })
    .expect(403);
  await student.post(`/api/courses/${id}/enroll`).expect(201);
  await student.get(`/api/courses/${id}/certificate`).expect(403);
  await student
    .post(`/api/courses/${id}/quiz`)
    .send({ answers: [0] })
    .expect(403);
  await student
    .post(`/api/courses/${id}/progress`)
    .send({ lessonId: randomUUID() })
    .expect(400);
  await student
    .post(`/api/courses/${id}/progress`)
    .send({ lessonId })
    .expect(200);
  await student
    .post(`/api/courses/${id}/progress`)
    .send({ lessonId })
    .expect(200);
  const me = await student.get("/api/me");
  assert.equal(me.body.enrollments[0].completed.length, 1);
  const o = await other.get("/api/me");
  assert.equal(o.body.enrollments.length, 0);
  await other.get(`/api/courses/${id}/certificate`).expect(403);
});
test("cuestionario corrige en servidor y certificado PDF conserva mejor nota", async () => {
  await student
    .post(`/api/courses/${id}/quiz`)
    .send({ answers: [99] })
    .expect(400);
  let r = await student
    .post(`/api/courses/${id}/quiz`)
    .send({ answers: [1] })
    .expect(200);
  assert.equal(r.body.score, 0);
  await student.get(`/api/courses/${id}/certificate`).expect(403);
  r = await student
    .post(`/api/courses/${id}/quiz`)
    .send({ answers: [0] })
    .expect(200);
  assert.equal(r.body.score, 100);
  assert.ok(r.body.enrollment.certificateId);
  const pdf = await student
    .get(`/api/courses/${id}/certificate`)
    .expect(200)
    .expect("Content-Type", /pdf/);
  assert.equal(pdf.body.subarray(0, 4).toString(), "%PDF");
  r = await student
    .post(`/api/courses/${id}/quiz`)
    .send({ answers: [1] })
    .expect(200);
  assert.equal(r.body.best, 100);
});
test("notas privadas y aportes validados sin cobro", async () => {
  await student
    .put(`/api/courses/${id}/notes`)
    .send({ body: "Mis notas privadas <script>" })
    .expect(200);
  assert.equal(
    (await student.get(`/api/courses/${id}/notes`)).body.body,
    "Mis notas privadas <script>",
  );
  await other.get(`/api/courses/${id}/notes`).expect(403);
  await student
    .post("/api/contributions")
    .send({ amount: 1, frequency: "once", message: "" })
    .expect(400);
  await student
    .post("/api/contributions")
    .send({ amount: 5000, frequency: "once", message: "Apoyo educativo" })
    .expect(201);
  assert.equal((await other.get("/api/me")).body.contributions.length, 0);
  await student.get("/api/admin/stats").expect(403);
  await admin.get("/api/admin/stats").expect(200);
});
test("actualizar reinicia certificados, borradores privados y eliminación en cascada", async () => {
  await admin
    .put("/api/courses/" + id)
    .send({ ...course, published: false })
    .expect(200);
  assert.equal(courseById(id).published, false);
  assert.equal(
    (await student.get("/api/me")).body.enrollments[0].certificateId,
    null,
  );
  await student.get("/api/courses/" + id).expect(404);
  await admin.get("/api/courses/" + id).expect(200);
  await admin.delete("/api/courses/" + id).expect(204);
  await admin.get("/api/courses/" + id).expect(404);
  assert.equal((await student.get("/api/me")).body.enrollments.length, 0);
});
test("rol se consulta en cada petición y logout revoca token", async () => {
  db.prepare("UPDATE users SET role=? WHERE id=?").run("student", adminId);
  await admin.get("/api/admin/stats").expect(403);
  await student.post("/api/auth/logout").expect(204);
  await request(app)
    .get("/api/auth/me")
    .set("Cookie", stolenCookie)
    .expect(401);
});
