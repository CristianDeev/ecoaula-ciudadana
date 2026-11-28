import { portal } from "./portal.js";
const $ = (s, root = document) => root.querySelector(s);
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
let user = null,
  courses = [],
  mine = { enrollments: [], contributions: [] },
  registering = false,
  renderVersion = 0;
const main = $("#main");
const extra = portal({
  api,
  esc,
  notify,
  getUser: () => user,
  setUser: (u) => (user = u),
  sessionUI,
  main,
});
const dateLabel = (value) =>
  new Date(value).toLocaleDateString("es-CO", { timeZone: "America/Bogota" });
async function api(path, options = {}) {
  const res = await fetch("/api" + path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...options,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && user) {
      user = null;
      sessionUI();
    }
    throw Object.assign(
      new Error(data.error || "No se pudo completar la solicitud."),
      { status: res.status },
    );
  }
  return data;
}
function notify(message, error = false) {
  const node = $("#notice");
  node.className = "notice" + (error ? " error" : "");
  node.textContent = message;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => {
    node.className = "";
    node.textContent = "";
  }, 6500);
}
function sessionUI() {
  document.documentElement.dataset.theme = user?.theme || "green";
  document
    .querySelectorAll("[data-private]")
    .forEach((e) => (e.hidden = !user));
  document
    .querySelectorAll("[data-admin]")
    .forEach((e) => (e.hidden = user?.role !== "admin"));
  $("#session").innerHTML = user
    ? `<a class="session-profile" href="#profile" aria-label="Mi perfil">${esc(user.avatar || "🌱")} ${esc(user.username || user.name.split(" ")[0])}</a><button id="logout" class="text-button">Salir</button>`
    : '<button id="login" class="text-button">Entrar</button><button id="signup" class="primary">Crear cuenta ↗</button>';
  $("#login")?.addEventListener("click", () => showAuth(false));
  $("#signup")?.addEventListener("click", () => showAuth(true));
  $("#logout")?.addEventListener("click", async () => {
    try {
      await api("/auth/logout", { method: "POST" });
      user = null;
      mine = { enrollments: [], contributions: [] };
      sessionUI();
      location.hash = "home";
      await render();
      notify("Sesión cerrada.");
    } catch (e) {
      notify(e.message, true);
    }
  });
}
function showAuth(register = false) {
  $("#auth-password").type = "password";
  $("#show-password").textContent = "Ver";
  $("#show-password").setAttribute("aria-pressed", "false");
  document
    .querySelectorAll("[data-auth-mode]")
    .forEach((tab) =>
      tab.setAttribute(
        "aria-selected",
        String((tab.dataset.authMode === "register") === register),
      ),
    );
  registering = register;
  $("#auth-title").textContent = register
    ? "¡Únete al parche!"
    : "¡Qué bueno verte!";
  $("#auth-description").textContent = register
    ? "Crea tu cuenta y elige lo que quieres aprender."
    : "Entra para continuar tu recorrido.";
  $("#name-label").hidden = !register;
  $("#name-label input").required = register;
  $("#auth-form button[type=submit]").textContent = register
    ? "Crear mi cuenta →"
    : "Iniciar sesión →";
  $("#auth-toggle").textContent = register
    ? "Ya tengo cuenta"
    : "¿Primera vez? Crea tu cuenta";
  $("#auth-form [name=password]").autocomplete = register
    ? "new-password"
    : "current-password";
  $("#auth-error").textContent = "";
  if (!$("#auth").open) $("#auth").showModal();
}
document
  .querySelectorAll("[data-auth-mode]")
  .forEach((tab) =>
    tab.addEventListener("click", () =>
      showAuth(tab.dataset.authMode === "register"),
    ),
  );
document.querySelector("#show-password").addEventListener("click", () => {
  const input = document.querySelector("#auth-form [name=password]");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  document.querySelector("#show-password").textContent = show
    ? "Ocultar"
    : "Ver";
  document
    .querySelector("#show-password")
    .setAttribute("aria-pressed", String(show));
});
$("#auth .close").addEventListener("click", () => $("#auth").close());
$("#auth-toggle").addEventListener("click", () => showAuth(!registering));
$("#auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = $("button[type=submit]", e.target);
  button.disabled = true;
  try {
    const f = Object.fromEntries(new FormData(e.target));
    if (!registering) delete f.name;
    const r = await api("/auth/" + (registering ? "register" : "login"), {
      method: "POST",
      body: f,
    });
    user = r.user;
    $("#auth").close();
    e.target.reset();
    sessionUI();
    const destination = registering
      ? "#profile"
      : !location.hash || location.hash === "#home"
        ? user.role === "admin"
          ? "#admin"
          : "#dashboard"
        : location.hash;
    if (location.hash !== destination) location.hash = destination;
    else await render();
    notify("¡Bienvenido a EcoAula!");
  } catch (err) {
    $("#auth-error").textContent = err.message;
  } finally {
    button.disabled = false;
  }
});
const courseImages = {
  Ambiente: [
    "gemini-ambiente.webp",
    "Imagen conceptual de un río andino rodeado de bosque tropical",
  ],
  Ciudadanía: [
    "gemini-ciudadania.webp",
    "Imagen conceptual de jóvenes conversando en una huerta comunitaria",
  ],
  "Pensamiento crítico": [
    "gemini-pensamiento.webp",
    "Imagen conceptual de un cuaderno de campo, una lupa y herramientas de investigación",
  ],
};
function art(c) {
  const [file, alt] = courseImages[c.category] || courseImages.Ambiente;
  return (
    '<img src="assets/' +
    file +
    '" alt="' +
    alt +
    '" width="900" height="506" loading="lazy" decoding="async">'
  );
}

function categoryClass(category) {
  return category === "Ciudadanía"
    ? "category-ciudadania"
    : category === "Pensamiento crítico"
      ? "category-pensamiento"
      : "category-ambiente";
}
function emptyState(message) {
  return (
    '<div class="empty"><img src="assets/leaf.svg" alt="" width="88" height="88"><p>' +
    message +
    "</p></div>"
  );
}
function celebrate() {
  if (document.documentElement.dataset.motion === "reduced") return;
  const el = document.createElement("div");
  el.className = "confetti";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = "<i></i>".repeat(12);
  document.body.append(el);
  setTimeout(() => el.remove(), 950);
}
function lessonText(content) {
  let paragraphs = content.split(/\n\s*\n/);
  if (paragraphs.length === 1) {
    const sentences = content.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚ¿¡])/u);
    paragraphs = [];
    for (let i = 0; i < sentences.length; i += 3)
      paragraphs.push(sentences.slice(i, i + 3).join(" "));
  }
  return paragraphs.map((p) => "<p>" + esc(p) + "</p>").join("");
}
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-signup]")) {
    event.preventDefault();
    showAuth(true);
  }
});

function card(c) {
  const e = mine.enrollments.find((x) => x.courseId === c.id);
  const percentage = e
    ? Math.round((e.completed.length / c.lessons.length) * 100)
    : 0;
  return `<article class="card ${categoryClass(c.category)}"><a class="card-art" href="#course/${c.id}" aria-label="Ver ${esc(c.title)}">${art(c)}<span class="pill">${esc(c.category)}</span></a><div class="card-body">${!c.published ? '<div><span class="pill">Borrador</span></div>' : ""}<h3><a href="#course/${c.id}">${esc(c.title)}</a></h3><p>${esc(c.description)}</p><div class="card-meta"><span>⏱ ${c.duration} min</span><span>${c.lessons.length} lecciones</span><span>${esc(c.level)}</span></div>${e ? `<p class="small">${e.completed.length} de ${c.lessons.length} lecciones · ${percentage} %</p><progress class="progress" max="100" value="${percentage}" aria-label="Progreso del curso"></progress>` : ""}<a class="card-link" href="#course/${c.id}">${e ? "Seguir aprendiendo" : "Entrar al curso"} <span aria-hidden="true">→</span></a></div></article>`;
}
function home() {
  const featured = courses.filter((c) => c.published).slice(0, 3);
  main.innerHTML = `<div class="hero-wrap"><section class="container hero"><div><span class="pill">🌱 Gratis y para todos</span><h1>Aprende a cuidar<br>tu ciudad.<br><em>¡Sin aburrirte!</em></h1><p>Cursos cortos sobre ambiente, ciudadanía y pensamiento crítico. Lee, practica, responde un quiz y gana tu certificado.</p><div class="actions"><a class="button primary" href="#catalog">Ver los cursos →</a>${user ? '<a class="button light" href="#dashboard">Mi aprendizaje</a>' : '<button class="light" data-signup>Crear mi cuenta gratis</button>'}</div><div class="hero-hints"><span>✓ Sin costo</span><span>✓ A tu ritmo</span><span>✓ Desde tu celular</span></div></div><div class="hero-picture"><div class="hero-art"><img src="assets/gemini-territorio.webp" alt="Imagen conceptual de jóvenes explorando un río andino" width="1600" height="900" fetchpriority="high"><span class="scene-chip">100 % gratis</span><div class="art-label">Aprende algo nuevo<strong>¡Y llévalo a tu barrio!</strong></div></div><p class="photo-caption">Imagen conceptual creada con Gemini</p></div></section></div><section class="how-band"><div class="container"><h2>¿Cómo va la cosa?</h2><div class="how-grid"><article class="how-card"><span class="step-number">1</span><div><h3>Elige un curso</h3><p>Busca el tema que más te llame la atención.</p></div></article><article class="how-card"><span class="step-number">2</span><div><h3>Aprende a tu ritmo</h3><p>Lee, mira los recursos y marca las lecciones que termines.</p></div></article><article class="how-card"><span class="step-number">3</span><div><h3>Gana tu certificado</h3><p>Completa las lecciones y aprueba el quiz con 70 % o más.</p></div></article></div></div></section><section class="container"><h2>¿Qué te da curiosidad?</h2><div class="category-grid"><a class="category-tile category-ambiente" href="#catalog/Ambiente"><span class="category-icon" aria-hidden="true">🌱</span><strong>Ambiente →</strong><p>Agua, residuos y cómo cuidar lo que nos rodea.</p></a><a class="category-tile category-ciudadania" href="#catalog/Ciudadan%C3%ADa"><span class="category-icon" aria-hidden="true">🤝</span><strong>Ciudadanía →</strong><p>Participa, opina y mejora tu barrio.</p></a><a class="category-tile category-pensamiento" href="#catalog/Pensamiento%20cr%C3%ADtico"><span class="category-icon" aria-hidden="true">🔎</span><strong>Pensamiento crítico →</strong><p>Pregunta, compara y no tragues entero.</p></a></div><div class="section-head"><div><span class="eyebrow">Tu primer paso está aquí</span><h2>Empieza por aquí</h2><p>Elige un tema. Lo demás lo vas descubriendo.</p></div><a class="button" href="#catalog">Ver todos los cursos →</a></div><div class="grid">${featured.map(card).join("") || emptyState("Pronto tendremos nuevos cursos. ¡Vuelve a visitarnos!")}</div><div class="banner"><div><span class="eyebrow">El aula también es un parche</span><h2>¿Quieres que esto crezca?</h2><p>Cuéntanos cuánto te gustaría aportar. Por ahora es solo una intención: no cobramos nada.</p></div><a class="button light" href="#support">Quiero apoyar →</a></div></section>`;
}
function catalog(initialCategory = "") {
  const categories = ["", "Ambiente", "Ciudadanía", "Pensamiento crítico"];
  let selected = "";
  try {
    const decoded = decodeURIComponent(initialCategory);
    if (categories.includes(decoded)) selected = decoded;
  } catch {}
  main.innerHTML = `<section class="container"><span class="eyebrow">Algo nuevo por aprender</span><h1>Todos los cursos</h1><p>Elige uno y empieza hoy. Son gratis.</p><div class="filters"><input id="search" type="search" placeholder="¿Qué quieres aprender?" aria-label="Buscar cursos"></div><div class="filter-chips" role="group" aria-label="Filtrar por categoría">${categories.map((category) => `<button type="button" data-category="${esc(category)}" class="${categoryClass(category)}" aria-pressed="${selected === category}">${category || "Todos"}</button>`).join("")}</div><p id="result-count" class="small" aria-live="polite"></p><div id="course-grid" class="grid"></div></section>`;
  function filter() {
    const query = $("#search").value.toLocaleLowerCase("es");
    const filtered = courses.filter(
      (c) =>
        (c.published || user?.role === "admin") &&
        (!selected || c.category === selected) &&
        (c.title + " " + c.description).toLocaleLowerCase("es").includes(query),
    );
    $("#result-count").textContent =
      `${filtered.length} ${filtered.length === 1 ? "curso para ti" : "cursos para ti"}`;
    $("#course-grid").innerHTML =
      filtered.map(card).join("") ||
      emptyState(
        "No encontramos nada con esa búsqueda. ¡Prueba con otra palabra!",
      );
    document
      .querySelectorAll("[data-category]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.category === selected),
        ),
      );
  }
  $("#search").addEventListener("input", filter);
  document.querySelectorAll("[data-category]").forEach((button) =>
    button.addEventListener("click", () => {
      selected = button.dataset.category;
      filter();
    }),
  );
  filter();
}
async function coursePage(id) {
  const { course: c } = await api("/courses/" + id);
  let e = mine.enrollments.find((x) => x.courseId === id);
  let note = "";
  const header = `<a class="text-button" href="#catalog">← Volver a los cursos</a><div class="course-intro ${categoryClass(c.category)}"><div class="detail-head"><span class="eyebrow">${esc(c.category)}</span><h1>${esc(c.title)}</h1><p>${esc(c.description)}</p><div class="card-meta"><span>⏱ ${c.duration} min</span><span>${c.lessons.length} lecciones</span><span>${esc(c.level)}</span></div></div><div class="course-cover">${art(c)}</div></div>`;
  main.innerHTML = `<section class="container">${header}${!e ? `<div class="panel"><h2>¿Le damos?</h2><p>Inscríbete gratis, completa las lecciones y responde el quiz. Con 70 % o más ganas tu certificado.</p><button id="enroll" class="primary">${user ? "Inscribirme gratis →" : "Entrar para inscribirme →"}</button></div>` : `<div class="detail-layout"><aside class="lesson-sidebar"><details id="lesson-map" class="panel lesson-map" open><summary>Mi camino <span aria-hidden="true">🌱</span></summary><p id="course-progress-label" class="small"></p><progress id="course-progress" class="progress" max="100" aria-label="Progreso del curso"></progress><div id="lesson-buttons"></div><button id="open-quiz" class="lesson-nav">🏁 Hacer el quiz final</button><div id="certificate-slot"></div></details></aside><div id="lesson-area" class="panel"></div></div>`}</section>`;
  if (!e) {
    $("#enroll").addEventListener("click", async () => {
      if (!user) return showAuth(false);
      const b = $("#enroll");
      b.disabled = true;
      try {
        await api("/courses/" + id + "/enroll", { method: "POST" });
        await render();
        notify("¡Ya estás dentro! Vamos con la primera lección.");
      } catch (err) {
        notify(err.message, true);
        b.disabled = false;
      }
    });
    return;
  }
  try {
    note = (await api("/courses/" + id + "/notes")).body;
  } catch (err) {
    notify(err.message, true);
  }
  const mobile = () => window.matchMedia("(max-width:800px)").matches;
  function captureNote() {
    if ($("#notes")) note = $("#notes").value;
  }
  function goToContent() {
    if (mobile()) {
      $("#lesson-map").open = false;
      $("#lesson-area").scrollIntoView({
        behavior:
          document.documentElement.dataset.motion === "reduced"
            ? "auto"
            : "smooth",
        block: "start",
      });
    }
  }
  function updateMap() {
    const percent = Math.round((e.completed.length / c.lessons.length) * 100);
    $("#course-progress-label").textContent =
      `${e.completed.length} de ${c.lessons.length} lecciones · ${percent} %`;
    $("#course-progress").value = percent;
    $("#lesson-buttons").innerHTML = c.lessons
      .map(
        (l, i) =>
          `<button class="lesson-nav ${e.completed.includes(l.id) ? "is-complete" : ""}" data-lesson="${i}"><span class="lesson-number">${e.completed.includes(l.id) ? "✓" : i + 1}</span><span>${esc(l.title)}</span></button>`,
      )
      .join("");
    document.querySelectorAll("[data-lesson]").forEach((b) =>
      b.addEventListener("click", () => {
        openLesson(Number(b.dataset.lesson));
        goToContent();
      }),
    );
    $("#certificate-slot").innerHTML = e.certificateId
      ? `<a class="button light" href="/api/courses/${id}/certificate">Mi certificado ↓</a>`
      : "";
  }
  function openLesson(index) {
    captureNote();
    const l = c.lessons[index];
    document.querySelectorAll("[data-lesson]").forEach((b) => {
      const active = Number(b.dataset.lesson) === index;
      b.classList.toggle("active", active);
      if (active) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
    $("#lesson-area").innerHTML =
      `<span class="eyebrow">Lección ${index + 1} de ${c.lessons.length}</span><h2>${esc(l.title)}</h2><div class="lesson-content">${lessonText(l.content)}</div>${l.url ? `<p><a class="button light" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${l.type === "pdf" ? "Abrir el PDF" : "Ver el video"} ↗</a></p>` : ""}<div class="lesson-toolbar">${index > 0 ? '<button id="previous">← Anterior</button>' : ""}<button id="complete" class="primary" ${e.completed.includes(l.id) ? "disabled" : ""}>${e.completed.includes(l.id) ? "✓ Ya la terminaste" : "✓ Ya la terminé"}</button><button id="next">${index < c.lessons.length - 1 ? "Siguiente →" : "Hacer el quiz →"}</button></div><div class="notebook"><h3>✎ Mi cuaderno</h3><p class="small">Estas notas son solo tuyas.</p><label>Escribe lo que quieras recordar<textarea id="notes" maxlength="10000">${esc(note)}</textarea></label><button id="save-note" class="light">Guardar nota</button></div>`;
    $("#previous")?.addEventListener("click", () => {
      openLesson(index - 1);
      goToContent();
    });
    $("#next").addEventListener("click", () => {
      index < c.lessons.length - 1 ? openLesson(index + 1) : showQuiz();
      goToContent();
    });
    $("#complete").addEventListener("click", async () => {
      const b = $("#complete");
      b.disabled = true;
      captureNote();
      try {
        e = (
          await api("/courses/" + id + "/progress", {
            method: "POST",
            body: { lessonId: l.id },
          })
        ).enrollment;
        updateMap();
        openLesson(Math.min(index + 1, c.lessons.length - 1));
        celebrate();
        notify("¡Lección lista! Vas muy bien.");
        goToContent();
      } catch (err) {
        notify(err.message, true);
        b.disabled = false;
      }
    });
    $("#save-note").addEventListener("click", async () => {
      captureNote();
      const b = $("#save-note");
      b.disabled = true;
      try {
        await api("/courses/" + id + "/notes", {
          method: "PUT",
          body: { body: note },
        });
        notify("¡Nota guardada!");
      } catch (err) {
        notify(err.message, true);
      } finally {
        b.disabled = false;
      }
    });
  }
  function showQuiz() {
    captureNote();
    if (e.completed.length !== c.lessons.length) {
      $("#lesson-area").innerHTML =
        '<span class="eyebrow">Un paso a la vez</span><h2>Primero, termina las lecciones 🌱</h2><p>Te faltan algunas. Abre «Mi camino», termina cada lección y vuelve al quiz.</p>';
      return;
    }
    document
      .querySelectorAll("[data-lesson]")
      .forEach((b) => b.classList.remove("active"));
    $("#lesson-area").innerHTML =
      `<span class="eyebrow">Ahora te toca a ti</span><h2>El quiz final 🏁</h2><p>Elige una respuesta por pregunta. Con 70 % o más apruebas. Puedes intentarlo otra vez: guardamos tu mejor resultado.</p><form id="quiz">${c.questions.map((q, i) => `<fieldset class="quiz-question"><legend>${i + 1}. ${esc(q.prompt)}</legend>${q.options.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}" required><span class="option-letter">${"ABCD"[j]}</span><span>${esc(o)}</span></label>`).join("")}</fieldset>`).join("")}<button class="primary">Enviar mis respuestas →</button></form><div id="quiz-result" aria-live="polite"></div>`;
    $("#quiz").addEventListener("submit", async (event) => {
      event.preventDefault();
      const b = $("button", event.target);
      b.disabled = true;
      try {
        const f = new FormData(event.target);
        const r = await api("/courses/" + id + "/quiz", {
          method: "POST",
          body: { answers: c.questions.map((q, i) => Number(f.get("q" + i))) },
        });
        e = r.enrollment;
        updateMap();
        $("#quiz-result").innerHTML =
          `<div class="panel quiz-result"><h2>${r.passed ? "¡Aprobaste! 🎉" : "¡Vamos con otro intento!"}</h2><span class="result-score">${r.score} %</span><p>Tu mejor resultado: ${r.best} %</p>${r.feedback.map((f, i) => `<div class="feedback-item ${f.correct ? "" : "is-wrong"}"><span class="pill">${f.correct ? "¡Bien!" : "Repásala"}</span><strong>Pregunta ${i + 1}</strong><p>${esc(f.explanation)}</p></div>`).join("")}${e.certificateId ? `<a class="button light" href="/api/courses/${id}/certificate">Descargar mi certificado ↓</a>` : "<p>Repasa las lecciones y vuelve a intentarlo. ¡Tú puedes!</p>"}</div>`;
        if (r.passed) celebrate();
        $("#quiz-result").scrollIntoView({
          behavior:
            document.documentElement.dataset.motion === "reduced"
              ? "auto"
              : "smooth",
          block: "start",
        });
      } catch (err) {
        notify(err.message, true);
      } finally {
        b.disabled = false;
      }
    });
  }
  updateMap();
  $("#open-quiz").addEventListener("click", () => {
    showQuiz();
    goToContent();
  });
  if (mobile()) $("#lesson-map").open = false;
  openLesson(Math.min(e.completed.length, c.lessons.length - 1));
}
function dashboard() {
  if (!user) return restricted();
  const active = courses.filter((c) =>
    mine.enrollments.some((e) => e.courseId === c.id),
  );
  const certs = mine.enrollments.filter((e) => e.certificateId);
  main.innerHTML = `<section class="container"><p class="eyebrow">Tu propio camino</p><h1>¡Hola, ${esc(user.name.split(" ")[0])}! 👋</h1><p>Esto es lo que llevas hasta ahora. ¡Cada paso cuenta!</p><div class="grid"><div class="stat"><strong>${active.length}</strong>Cursos inscritos</div><div class="stat"><strong>${certs.length}</strong>Certificados obtenidos</div><div class="stat"><strong>${mine.enrollments.reduce((sum, e) => sum + e.completed.length, 0)}</strong>Lecciones completadas</div></div><div class="section-head"><h2>Mi aprendizaje</h2><a href="#catalog">Explorar más cursos ↗</a></div><div class="grid">${active.map(card).join("") || '<div class="empty">Tu primera ruta te espera. <a href="#catalog">Explorar cursos →</a></div>'}</div><h2>Mis certificados</h2>${certs.length ? certs.map((e) => `<div class="ticket"><strong>${esc(e.title)}</strong><p>Resultado: ${e.score} % · ${esc(dateLabel(e.completedAt))}</p><a class="button" href="/api/courses/${e.courseId}/certificate">Descargar PDF ↓</a><p class="small">Código: ${esc(e.certificateId)}</p></div>`).join("") : '<p class="empty">Al completar las lecciones y aprobar una evaluación encontrarás tu certificado aquí.</p>'}<h2>Mis intenciones de aporte</h2><p class="small">Demostración académica: estos registros no representan pagos ni suscripciones activas.</p>${mine.contributions.length ? `<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Monto COP</th><th>Frecuencia propuesta</th></tr></thead><tbody>${mine.contributions.map((c) => `<tr><td>${esc(dateLabel(c.createdAt))}</td><td>${c.amount.toLocaleString("es-CO")}</td><td>${c.frequency === "monthly" ? "Mensual" : "Única"}</td></tr>`).join("")}</tbody></table></div>` : '<p class="small">Aún no has registrado aportes.</p>'}</section>`;
}
function support() {
  main.innerHTML = `<section class="container support-page"><span class="eyebrow">Entre todos, crece</span><h1>¿Le echas una mano al aula?</h1><p>Queremos hacer más cursos y materiales para la comunidad. Aprender aquí seguirá siendo gratis, aportes o no.</p><div class="support-warning"><strong>Ojo: aquí no se paga nada.</strong><br>Solo nos cuentas cuánto te gustaría aportar. No pedimos tarjetas ni activamos cobros.</div><form id="support-form" class="panel"><h2>Tu intención de apoyo</h2><label>¿Cuánto te gustaría aportar? (COP)<input name="amount" type="number" min="2000" max="1000000" step="1" value="5000" required></label><div class="amount-options" role="group" aria-label="Montos sugeridos">${[5000, 10000, 20000, 50000].map((amount) => `<button type="button" data-amount="${amount}" aria-pressed="${amount === 5000}">$${amount.toLocaleString("es-CO")}</button>`).join("")}</div><p class="small">También puedes escribir otro valor entre $2.000 y $1.000.000.</p><fieldset class="quiz-question"><legend>¿Con qué frecuencia?</legend><div class="frequency-options"><label><input type="radio" name="frequency" value="once" checked>Una sola vez</label><label><input type="radio" name="frequency" value="monthly">Cada mes</label></div><p class="small">Es una propuesta. No se programa ningún cobro.</p></fieldset><label>¿Quieres dejarnos un mensaje? (opcional)<textarea name="message" maxlength="500" placeholder="¿Qué tema te gustaría aprender?"></textarea></label><label class="checkbox"><input type="checkbox" required>Entiendo que esto es solo una intención. No se cobra nada ahora.</label><button class="primary">${user ? "Enviar mi intención de apoyo →" : "Entrar para enviar mi apoyo →"}</button></form></section>`;
  const amountInput = $("#support-form [name=amount]");
  const updateAmounts = () =>
    document
      .querySelectorAll("[data-amount]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(Number(b.dataset.amount) === Number(amountInput.value)),
        ),
      );
  document.querySelectorAll("[data-amount]").forEach((b) =>
    b.addEventListener("click", () => {
      amountInput.value = b.dataset.amount;
      updateAmounts();
    }),
  );
  amountInput.addEventListener("input", updateAmounts);
  $("#support-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!user) return showAuth(false);
    const b =
      $("button[type=submit]", event.target) ||
      $("button.primary", event.target);
    b.disabled = true;
    try {
      const f = Object.fromEntries(new FormData(event.target));
      const r = await api("/contributions", {
        method: "POST",
        body: { ...f, amount: Number(f.amount) },
      });
      event.target.reset();
      updateAmounts();
      notify(r.message);
    } catch (err) {
      notify(err.message, true);
    } finally {
      b.disabled = false;
    }
  });
}
function restricted(admin = false) {
  main.innerHTML = `<section class="container"><div class="panel"><h1>${user ? "Acceso restringido" : "Tu aula te espera"}</h1><p>${user ? "403 · Esta sección requiere permisos de administrador." : "Inicia sesión para ver tu aprendizaje y tus certificados."}</p>${!user ? '<button id="need-login" class="primary">Iniciar sesión</button>' : '<a class="button" href="#catalog">Volver a los cursos</a>'}</div></section>`;
  $("#need-login")?.addEventListener("click", () => showAuth(false));
}
async function adminPage() {
  if (user?.role !== "admin") return restricted(true);
  const stats = await api("/admin/stats");
  main.innerHTML = `<section class="container"><p class="eyebrow">Modo taller</p><div class="section-head"><div><h1>El taller del aula</h1><p>Aquí preparas los cursos y ves cómo va el parche.</p></div><button id="new-course" class="primary">+ Crear curso</button></div><div class="grid"><div class="stat"><strong>${stats.users.length}</strong>Personas registradas</div><div class="stat"><strong>${stats.enrollments.length}</strong>Inscripciones</div><div class="stat"><strong>${stats.enrollments.filter((e) => e.certificateId).length}</strong>Certificados emitidos</div></div><div class="admin-tabs" role="group" aria-label="Secciones del taller"><button class="button" data-admin-target="admin-courses" aria-current="true">Cursos</button><button class="button" data-admin-target="admin-progress">Seguimiento</button><button class="button" data-admin-target="admin-users">Personas</button><button class="button" data-admin-target="admin-support">Apoyos</button></div><section id="admin-courses" class="admin-section"><h2>Cursos y contenidos</h2><p class="editor-warning">⚠ Ojo: si cambias un curso, se reinician su progreso y sus certificados. Te pediremos confirmación antes de guardar.</p><div class="table-wrap"><table><thead><tr><th>Curso</th><th>Estado</th><th>Lecciones</th><th>Acciones</th></tr></thead><tbody>${courses.map((c) => `<tr><td>${esc(c.title)}</td><td>${c.published ? "Publicado" : "Borrador"}</td><td>${c.lessons.length}</td><td><button data-edit="${c.id}">Editar</button> <button data-delete="${c.id}" class="danger">Eliminar</button></td></tr>`).join("")}</tbody></table></div><div id="editor"></div></section><section id="admin-progress" class="admin-section" hidden><h2>¿Cómo va el aprendizaje?</h2><div class="table-wrap"><table><thead><tr><th>Estudiante</th><th>Curso</th><th>Lecciones</th><th>Mejor nota</th><th>Certificado</th></tr></thead><tbody>${stats.enrollments.map((e) => `<tr><td>${esc(e.name)}</td><td>${esc(e.title)}</td><td>${e.completed.length}</td><td>${e.score ?? "Pendiente"}</td><td>${e.certificateId ? "Emitido" : "Pendiente"}</td></tr>`).join("") || '<tr><td colspan="5">Todavía no hay inscripciones.</td></tr>'}</tbody></table></div></section><section id="admin-users" class="admin-section" hidden><h2>Las personas del aula</h2><div class="table-wrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead><tbody>${stats.users.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.role === "admin" ? "Administrador" : "Estudiante"}</td></tr>`).join("")}</tbody></table></div></section><section id="admin-support" class="admin-section" hidden><h2>Intenciones de apoyo</h2><p class="small">No son pagos recibidos ni ingresos confirmados.</p><div class="table-wrap"><table><thead><tr><th>Persona</th><th>Monto COP</th><th>Propuesta</th><th>Mensaje</th></tr></thead><tbody>${stats.contributions.map((c) => `<tr><td>${esc(c.name)}</td><td>${c.amount.toLocaleString("es-CO")}</td><td>${c.frequency === "monthly" ? "Mensual" : "Única"}</td><td>${esc(c.message)}</td></tr>`).join("") || '<tr><td colspan="4">Sin registros.</td></tr>'}</tbody></table></div></section></section>`;
  function selectAdmin(id) {
    document
      .querySelectorAll(".admin-section")
      .forEach((section) => (section.hidden = section.id !== id));
    document
      .querySelectorAll("[data-admin-target]")
      .forEach((button) =>
        button.setAttribute(
          "aria-current",
          String(button.dataset.adminTarget === id),
        ),
      );
  }
  document
    .querySelectorAll("[data-admin-target]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        selectAdmin(button.dataset.adminTarget),
      ),
    );
  $("#new-course").addEventListener("click", () => {
    selectAdmin("admin-courses");
    editor();
  });
  document
    .querySelectorAll("[data-edit]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        editor(courses.find((c) => c.id === b.dataset.edit)),
      ),
    );
  document.querySelectorAll("[data-delete]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (
        !confirm(
          "¿Eliminar este curso y su progreso, notas y certificados? Esta acción no se puede deshacer.",
        )
      )
        return;
      try {
        await api("/courses/" + b.dataset.delete, { method: "DELETE" });
        await render();
        notify("Curso eliminado.");
      } catch (e) {
        notify(e.message, true);
      }
    }),
  );
}
function editor(existing) {
  let lessons = existing
    ? structuredClone(existing.lessons)
    : [{ id: crypto.randomUUID(), title: "", type: "text", content: "" }];
  let questions = existing
    ? structuredClone(existing.questions)
    : [
        {
          id: crypto.randomUUID(),
          prompt: "",
          options: ["", "", "", ""],
          answer: 0,
          explanation: "",
        },
      ];
  const c = existing || {
    title: "",
    description: "",
    category: "Ambiente",
    level: "Inicial",
    duration: 60,
    published: false,
  };
  $("#editor").innerHTML =
    `<form id="course-form" class="panel editor"><div class="section-head"><h2>${existing ? "Editar curso" : "Nuevo curso"}</h2><button type="button" id="cancel-edit">Cerrar editor</button></div><h3>1 · Los datos del curso</h3><label>Título<input name="title" value="${esc(c.title)}" required minlength="5" maxlength="120"></label><label>Descripción<textarea name="description" required minlength="30" maxlength="3000">${esc(c.description)}</textarea></label><div class="row"><label>Categoría<select name="category">${["Ambiente", "Ciudadanía", "Pensamiento crítico"].map((v) => `<option${v === c.category ? " selected" : ""}>${v}</option>`).join("")}</select></label><label>Nivel<select name="level">${["Inicial", "Intermedio"].map((v) => `<option${v === c.level ? " selected" : ""}>${v}</option>`).join("")}</select></label><label>Duración (minutos)<input name="duration" type="number" min="10" max="10000" value="${c.duration}" required></label></div><label class="checkbox"><input name="published" type="checkbox"${c.published ? " checked" : ""}>Publicar en el catálogo</label><h3>2 · Las lecciones</h3><p class="small">Publica textos y enlaces HTTPS a PDF o videos. Los archivos se alojan en el servicio de tu elección.</p><div id="lesson-editor"></div><button type="button" id="add-lesson">+ Añadir lección</button><h3>3 · Las preguntas del quiz</h3><div id="question-editor"></div><button type="button" id="add-question">+ Añadir pregunta</button><p id="editor-error" class="error" role="alert"></p><div class="actions"><button class="primary" type="submit">Guardar curso →</button></div></form>`;
  function capture() {
    document.querySelectorAll("[data-lesson-index]").forEach((n) => {
      const i = Number(n.dataset.lessonIndex);
      for (const key of ["title", "type", "content", "url"]) {
        const v = $(`[data-field="${key}"]`, n).value;
        if (key === "url" && !v) delete lessons[i].url;
        else lessons[i][key] = v;
      }
    });
    document.querySelectorAll("[data-question-index]").forEach((n) => {
      const i = Number(n.dataset.questionIndex);
      questions[i].prompt = $("[data-field=prompt]", n).value;
      questions[i].explanation = $("[data-field=explanation]", n).value;
      questions[i].answer = Number($("[data-field=answer]", n).value);
      questions[i].options = [...n.querySelectorAll("[data-option]")].map(
        (x) => x.value,
      );
    });
  }
  function draw() {
    $("#lesson-editor").innerHTML = lessons
      .map(
        (l, i) =>
          `<fieldset data-lesson-index="${i}"><legend>Lección ${i + 1}</legend><label>Título<input data-field="title" value="${esc(l.title)}" minlength="3" maxlength="120" required></label><label>Tipo<select data-field="type">${["text", "pdf", "video"].map((t) => `<option value="${t}"${l.type === t ? " selected" : ""}>${{ text: "Texto", pdf: "PDF", video: "Video" }[t]}</option>`).join("")}</select></label><label>Contenido o introducción<textarea data-field="content" minlength="20" maxlength="20000" required>${esc(l.content)}</textarea></label><label>Enlace HTTPS o /api/resources/guia-territorio.pdf<input data-field="url" type="text" pattern="(https://.*|/api/resources/guia-territorio[.]pdf)" value="${esc(l.url || "")}"></label><button type="button" data-remove-lesson="${i}" class="danger">Quitar lección</button></fieldset>`,
      )
      .join("");
    $("#question-editor").innerHTML = questions
      .map(
        (q, i) =>
          `<fieldset data-question-index="${i}"><legend>Pregunta ${i + 1}</legend><label>Enunciado<input data-field="prompt" value="${esc(q.prompt)}" minlength="10" maxlength="500" required></label>${q.options.map((o, j) => `<label>Opción ${j + 1}<input data-option="${j}" value="${esc(o)}" required maxlength="300"></label>`).join("")}<label>Respuesta correcta<select data-field="answer">${q.options.map((o, j) => `<option value="${j}"${q.answer === j ? " selected" : ""}>Opción ${j + 1}</option>`).join("")}</select></label><label>Explicación<textarea data-field="explanation" minlength="5" maxlength="1000" required>${esc(q.explanation)}</textarea></label><button type="button" data-remove-question="${i}" class="danger">Quitar pregunta</button></fieldset>`,
      )
      .join("");
    document.querySelectorAll("[data-remove-lesson]").forEach((b) =>
      b.addEventListener("click", () => {
        if (lessons.length === 1)
          return notify("El curso necesita al menos una lección.", true);
        capture();
        lessons.splice(Number(b.dataset.removeLesson), 1);
        draw();
      }),
    );
    document.querySelectorAll("[data-remove-question]").forEach((b) =>
      b.addEventListener("click", () => {
        if (questions.length === 1)
          return notify("El curso necesita al menos una pregunta.", true);
        capture();
        questions.splice(Number(b.dataset.removeQuestion), 1);
        draw();
      }),
    );
  }
  draw();
  $("#editor").scrollIntoView({
    behavior:
      document.documentElement.dataset.motion === "reduced" ? "auto" : "smooth",
  });
  $("#cancel-edit").addEventListener("click", () =>
    $("#editor").replaceChildren(),
  );
  $("#add-lesson").addEventListener("click", () => {
    capture();
    lessons.push({
      id: crypto.randomUUID(),
      title: "",
      type: "text",
      content: "",
    });
    draw();
  });
  $("#add-question").addEventListener("click", () => {
    capture();
    questions.push({
      id: crypto.randomUUID(),
      prompt: "",
      options: ["", "", "", ""],
      answer: 0,
      explanation: "",
    });
    draw();
  });
  $("#course-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    capture();
    if (
      existing &&
      !confirm(
        "Guardar reiniciará el progreso y los certificados de este curso. ¿Continuar?",
      )
    )
      return;
    const f = Object.fromEntries(new FormData(event.target));
    const button = $("button[type=submit]", event.target);
    button.disabled = true;
    try {
      await api("/courses" + (existing ? "/" + existing.id : ""), {
        method: existing ? "PUT" : "POST",
        body: {
          title: f.title,
          description: f.description,
          category: f.category,
          level: f.level,
          duration: Number(f.duration),
          published: f.published === "on",
          lessons,
          questions,
        },
      });
      await render();
      notify("Curso guardado.");
    } catch (err) {
      $("#editor-error").textContent = err.message;
      button.disabled = false;
    }
  });
}
function about() {
  main.innerHTML = `<section class="container about-page"><span class="eyebrow">Conoce el parche</span><h1>Aprender juntos.<br><em>Hacer algo por el barrio.</em></h1><div class="panel"><h2>¿Qué es EcoAula?</h2><p>Un aula para entender lo que pasa a nuestro alrededor y animarnos a participar. Aquí hablamos de ambiente, ciudadanía y cómo revisar la información que recibimos.</p></div><div class="panel"><h2>¿Para quién es?</h2><p>Para ti. No necesitas saber del tema ni pagar. Solo trae curiosidad y ganas de aprender algo nuevo.</p><ol><li>Elige un curso que te llame la atención.</li><li>Lee, abre los recursos y guarda tus notas.</li><li>Termina las lecciones y responde el quiz.</li><li>Con 70 % o más, descarga tu certificado.</li></ol></div><div class="panel"><h2>¿Cómo se hizo?</h2><p>Es un proyecto universitario de Programación Web, hecho por Cristian Camilo Arboleda y Martin Mauricio Ortiz, con asistencia de IA.</p><p>Las fotografías son imágenes conceptuales generadas con Gemini. La dirección visual «Parche Verde» se trabajó con una propuesta de Claude.</p><p class="small">Los certificados son constancias de participación. No son títulos oficiales. El módulo de apoyo es una demostración: no recibe pagos.</p></div><a class="button primary" href="#catalog">Bueno, ¡vamos a los cursos! →</a></section>`;
}
async function render() {
  const version = ++renderVersion;
  main.innerHTML =
    '<section class="container"><div class="loading-state" role="status"><img src="assets/leaf.svg" alt="" width="90" height="90">Cargando tu aula…</div></section>';
  try {
    const data = await api("/courses");
    let m = { enrollments: [], contributions: [] };
    if (user) m = await api("/me");
    if (version !== renderVersion) return;
    courses = data.courses;
    mine = m;
    const [page, id] = (location.hash.slice(1) || "home").split("/");
    if (page === "home") home();
    else if (page === "catalog") catalog(id);
    else if (page === "course" && id) await coursePage(id);
    else if (page === "dashboard") {
      dashboard();
      if (user) await extra.board();
    } else if (page === "profile") extra.profile();
    else if (page === "support") support();
    else if (page === "admin") {
      await adminPage();
      if (user?.role === "admin") await extra.adminTools(courses);
    } else if (page === "about") about();
    else
      main.innerHTML =
        '<section class="container"><h1>Página no encontrada</h1><a href="#home">Volver al inicio →</a></section>';
  } catch (err) {
    main.innerHTML = `<section class="container"><div class="panel"><h2>No pudimos abrir esta sección</h2><p class="error">${esc(err.message)}</p><button id="retry">Intentar de nuevo</button> <a class="button" href="#home">Volver al inicio</a></div></section>`;
    $("#retry").addEventListener("click", render);
  }
}
window.addEventListener("hashchange", () => {
  render();
  window.scrollTo({
    top: 0,
    behavior:
      document.documentElement.dataset.motion === "reduced" ? "auto" : "smooth",
  });
});
try {
  user = (await api("/auth/me")).user;
} catch (e) {
  if (e.status !== 401) notify(e.message, true);
}
sessionUI();
await render();
