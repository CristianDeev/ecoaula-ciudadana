import { territoryGuide } from "../controllers/resources.js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import * as account from "../controllers/auth.js";
import * as courses from "../controllers/courses.js";
import * as learning from "../controllers/learning.js";
import { auth, admin } from "../middlewares/auth.js";
import * as portal from "../controllers/portal.js";
export const api = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Demasiados intentos. Intenta en 15 minutos." },
});
api.get("/resources/guia-territorio.pdf", territoryGuide);
api.get("/health", (req, res) => res.json({ status: "ok" }));
api.post("/auth/register", limiter, account.register);
api.post("/auth/login", limiter, account.login);
api.get("/auth/me", auth, (req, res) => res.json({ user: req.user }));
api.post("/auth/logout", auth, account.logout);
api.get("/courses", courses.list);
api.get("/courses/:id", courses.detail);
api.post("/courses", auth, admin, courses.create);
api.put("/courses/:id", auth, admin, courses.update);
api.delete("/courses/:id", auth, admin, courses.remove);
api.get("/me", auth, learning.mine);
api.post("/courses/:id/enroll", auth, learning.enroll);
api.post("/courses/:id/progress", auth, learning.progress);
api.post("/courses/:id/quiz", auth, learning.quiz);
api.get("/courses/:id/certificate", auth, learning.certificate);
api.get("/courses/:id/notes", auth, learning.getNote);
api.put("/courses/:id/notes", auth, learning.saveNote);
api.post("/contributions", auth, learning.contribute);
api.get("/admin/stats", auth, admin, learning.stats);
api.put("/auth/profile", auth, portal.profile);
api.get("/announcements", auth, portal.announcements);
api.get("/admin/users", auth, admin, portal.users);
api.patch("/admin/users/:id", auth, admin, portal.manageUser);
api.post("/admin/announcements", auth, admin, portal.saveAnnouncement);
api.put("/admin/announcements/:id", auth, admin, portal.saveAnnouncement);
api.patch("/admin/courses/:id/publication", auth, admin, portal.publish);
api.get("/admin/activity", auth, admin, portal.activity);
api.get("/admin/report.csv", auth, admin, portal.report);
