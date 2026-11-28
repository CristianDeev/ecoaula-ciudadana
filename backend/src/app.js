import express from "express";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "node:url";
import { api } from "./routes/api.js";
import { optionalAuth, sameOrigin } from "./middlewares/auth.js";
export const app = express();
app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        frameSrc: ["https://www.youtube-nocookie.com"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: null,
      },
    },
  }),
);
app.use(
  express.json({ limit: "1mb" }),
  cookieParser(),
  sameOrigin,
  optionalAuth,
);
app.use("/api", api);
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Endpoint no encontrado." }),
);
app.use(
  express.static(fileURLToPath(new URL("../../frontend", import.meta.url))),
);
app.use((req, res) => res.status(404).json({ error: "Página no encontrada." }));
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res
    .status(status)
    .json({
      error:
        status === 500
          ? "Ocurrió un error interno. Intenta de nuevo."
          : err.message,
    });
});
