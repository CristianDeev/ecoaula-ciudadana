import { db } from "../config/database.js";
export const userById = (id) =>
  db
    .prepare(
      "SELECT u.id,u.name,u.email,u.role,u.createdAt,p.username,COALESCE(p.bio,'') bio,COALESCE(p.avatar,'🌱') avatar,COALESCE(p.theme,'green') theme,COALESCE(p.active,1) active FROM users u LEFT JOIN profiles p ON p.userId=u.id WHERE u.id=?",
    )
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
