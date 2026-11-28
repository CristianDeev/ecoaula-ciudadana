import { db } from "../config/database.js";
export const userById = (id) =>
  db
    .prepare("SELECT id,name,email,role,createdAt FROM users WHERE id=?")
    .get(id);
export const courseById = (id) => {
  const c = db.prepare("SELECT * FROM courses WHERE id=?").get(id);
  return c
    ? {
        ...c,
        published: !!c.published,
        lessons: JSON.parse(c.lessons),
        questions: JSON.parse(c.questions),
      }
    : null;
};
export const enrollment = (userId, courseId) => {
  const e = db
    .prepare("SELECT * FROM enrollments WHERE userId=? AND courseId=?")
    .get(userId, courseId);
  return e ? { ...e, completed: JSON.parse(e.completed) } : null;
};
export function publicCourse(c, admin = false) {
  if (admin) return c;
  return {
    ...c,
    questions: c.questions.map(({ answer, explanation, ...q }) => q),
  };
}
