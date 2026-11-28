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
const dateLabel = value => new Date(value).toLocaleDateString("es-CO", {timeZone:"America/Bogota"});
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
  document
    .querySelectorAll("[data-private]")
    .forEach((e) => (e.hidden = !user));
  document
    .querySelectorAll("[data-admin]")
    .forEach((e) => (e.hidden = user?.role !== "admin"));
  $("#session").innerHTML = user
    ? `<span>${esc(user.name.split(" ")[0])}</span><button id="logout" class="text-button">Salir</button>`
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
  registering = register;
  $("#auth-title").textContent = register
    ? "Empieza a transformar"
    : "Qué bueno verte";
  $("#auth-description").textContent = register
    ? "Aprender y participar es para todos."
    : "Entra para continuar tu recorrido.";
  $("#name-label").hidden = !register;
  $("#name-label input").required = register;
  $("#auth-form button").textContent = register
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
    await render();
    notify("¡Bienvenido a EcoAula!");
  } catch (err) {
    $("#auth-error").textContent = err.message;
  } finally {
    button.disabled = false;
  }
});
const illustrations = [
  `<svg viewBox="0 0 500 300" aria-hidden="true"><rect width="500" height="300" fill="#dbe6c6"/><circle cx="395" cy="68" r="38" fill="#f6f1ca"/><path d="M0 220Q100 80 240 200T500 140V300H0" fill="#93ad79"/><path d="M0 270Q130 140 280 230T500 190V300H0" fill="#587b57"/><path d="M0 290Q170 210 310 270T500 250V300H0" fill="#2b5945"/><path d="M230 300Q300 245 270 200Q240 170 295 125" fill="none" stroke="#cee0c3" stroke-width="22"/><path d="M115 218V103M115 167Q55 150 60 100Q115 105 115 167M115 144Q165 125 170 80Q115 84 115 144" fill="#38684c" stroke="#38684c" stroke-width="6"/></svg>`,
  `<svg viewBox="0 0 500 300" aria-hidden="true"><rect width="500" height="300" fill="#e7e2cf"/><circle cx="250" cy="120" r="83" fill="#c2cf9c"/><path d="M75 270V165Q100 130 125 165V270M175 270V145Q200 110 225 145V270M275 270V155Q300 120 325 155V270M375 270V165Q400 130 425 165V270" fill="#52745c"/><g fill="#d9b78b"><circle cx="100" cy="115" r="24"/><circle cx="200" cy="95" r="24"/><circle cx="300" cy="105" r="24"/><circle cx="400" cy="115" r="24"/></g><path d="M220 150Q250 175 280 150" fill="none" stroke="#f9f4df" stroke-width="8"/><path d="M40 270H460" stroke="#2a5845" stroke-width="12"/></svg>`,
  `<svg viewBox="0 0 500 300" aria-hidden="true"><rect width="500" height="300" fill="#d7e0d9"/><rect x="105" y="47" width="230" height="220" rx="12" fill="#f7f6e9" transform="rotate(-8 220 150)"/><path d="M145 100H270M145 130H240M145 160H265M145 190H220" stroke="#9caf99" stroke-width="10"/><circle cx="315" cy="155" r="65" fill="#d9e9b4" fill-opacity=".7" stroke="#2d5945" stroke-width="15"/><path d="M362 205L416 264" stroke="#2d5945" stroke-width="24" stroke-linecap="round"/><path d="M288 152L307 170L341 133" fill="none" stroke="#427557" stroke-width="9"/></svg>`,
];
function art(c) {
  return illustrations[
    c.category === "Ciudadanía"
      ? 1
      : c.category === "Pensamiento crítico"
        ? 2
        : 0
  ];
}
function card(c) {
  const e = mine.enrollments.find((x) => x.courseId === c.id);
  return `<article class="card"><a class="card-art" href="#course/${c.id}" aria-label="Ver ${esc(c.title)}">${art(c)}</a><div class="card-body"><div><span class="pill">${esc(c.category)}</span> ${!c.published ? '<span class="pill">Borrador</span>' : ""}</div><h3><a href="#course/${c.id}">${esc(c.title)}</a></h3><p>${esc(c.description)}</p><div class="card-meta"><span>◷ ${c.duration} min</span><span>▤ ${c.lessons.length} lecciones</span><span>${esc(c.level)}</span></div>${e ? `<progress class="progress" max="100" value="${Math.round((e.completed.length / c.lessons.length) * 100)}" aria-label="Progreso del curso"></progress>` : ""}<a class="card-link" href="#course/${c.id}"><span>${e ? "Continuar aprendiendo" : "Conocer el curso"}</span><span>↗</span></a></div></article>`;
}
function home() {
  main.innerHTML = `<section class="container hero"><div><span class="pill">● UN AULA ABIERTA A NUEVAS POSIBILIDADES</span><h1>Aprender hoy.<br>Cuidar el mañana.<br><em>Transformar juntos.</em></h1><p>Conoce tu territorio, cuestiona la información y haz oír tu voz. Educación ambiental y ciudadana para pasar de las ideas a la acción.</p><div class="actions"><a class="button primary" href="#catalog">Explorar los cursos ↗</a><a class="button" href="#about">Conoce el proyecto</a></div><div class="metrics"><div><strong>3</strong>rutas de aprendizaje</div><div><strong>100 %</strong>acceso gratuito</div><div><strong>A tu ritmo</strong>desde cualquier lugar</div></div></div><div class="hero-art">${illustrations[0]}<div class="art-label"><span>PEQUEÑOS PASOS, CAMBIOS REALES</span><strong>Tu comunidad empieza contigo ↗</strong></div></div></section><div class="strip"><span>◌ Educación de calidad</span><span>♧ Sostenibilidad ambiental</span><span>☷ Participación ciudadana</span><span>↗ Pensamiento crítico</span></div><section class="container"><div class="section-head"><div><p class="eyebrow">CONOCIMIENTO QUE SE CONVIERTE EN ACCIÓN</p><h2>Encuentra tu próximo comienzo</h2><p>Recorridos cortos, preguntas importantes y herramientas para tu día a día.</p></div><a href="#catalog" class="text-button">Ver todos los cursos ↗</a></div><div class="grid">${
    courses
      .filter((c) => c.published)
      .slice(0, 3)
      .map(card)
      .join("") || '<p class="empty">Pronto encontrarás nuevos cursos.</p>'
  }</div><div class="banner"><div><p class="eyebrow">EL AULA LA SOSTENEMOS ENTRE TODOS</p><h2>La educación es un bien común.</h2><p>Los cursos siempre serán gratuitos. Conoce cómo puedes apoyar la producción de nuevos contenidos.</p></div><a class="button light" href="#support">Quiero apoyar ↗</a></div></section>`;
}
function catalog() {
  main.innerHTML = `<section class="container"><p class="eyebrow">EXPLORA · APRENDE · PARTICIPA</p><h1>Un mundo por comprender.</h1><p>Elige una ruta y avanza a tu ritmo. Todos los cursos incluyen evaluación y constancia de finalización.</p><div class="filters"><input id="search" type="search" placeholder="Buscar por título o descripción" aria-label="Buscar cursos"><select id="category" aria-label="Filtrar por categoría"><option value="">Todas las categorías</option><option>Ambiente</option><option>Ciudadanía</option><option>Pensamiento crítico</option></select></div><p id="result-count" class="small" aria-live="polite"></p><div id="course-grid" class="grid"></div></section>`;
  function filter() {
    const q = $("#search").value.toLocaleLowerCase("es");
    const category = $("#category").value;
    const filtered = courses.filter(
      (c) =>
        (c.published || user?.role === "admin") &&
        (!category || c.category === category) &&
        (c.title + " " + c.description).toLocaleLowerCase("es").includes(q),
    );
    $("#result-count").textContent = `${filtered.length} cursos encontrados`;
    $("#course-grid").innerHTML =
      filtered.map(card).join("") ||
      '<p class="empty">No encontramos cursos con esos criterios. Prueba otra búsqueda.</p>';
  }
  $("#search").addEventListener("input", filter);
  $("#category").addEventListener("change", filter);
  filter();
}
async function coursePage(id) {
  const { course: c } = await api("/courses/" + id);
  let e = mine.enrollments.find((x) => x.courseId === id);
  main.innerHTML = `<section class="container"><a href="#catalog" class="small">← Todos los cursos</a><div class="detail-head"><p class="eyebrow">${esc(c.category)} · ${esc(c.level)} · ${c.duration} MINUTOS</p><h1>${esc(c.title)}</h1><p>${esc(c.description)}</p></div>${!e ? `<div class="panel"><h3>Tu recorrido comienza aquí</h3><p>${c.lessons.length} lecciones · Evaluación final · Aprueba con 70 % para obtener tu constancia.</p><button id="enroll" class="primary">${user ? "Inscribirme gratis →" : "Iniciar sesión para inscribirme →"}</button></div>` : `<div class="detail-layout"><aside><div class="panel"><p class="eyebrow">TU RECORRIDO</p><progress class="progress" max="100" value="${Math.round((e.completed.length / c.lessons.length) * 100)}" aria-label="Progreso del curso"></progress><p class="small">${e.completed.length} de ${c.lessons.length} lecciones completadas</p>${c.lessons.map((l, i) => `<button class="lesson-nav" data-lesson="${i}">${e.completed.includes(l.id) ? "✓" : "○"} ${i + 1}. ${esc(l.title)}</button>`).join("")}<button id="open-quiz" class="lesson-nav">◇ Evaluación final</button>${e.certificateId ? `<a class="button primary" href="/api/courses/${id}/certificate">Descargar certificado ↓</a>` : ""}</div></aside><div id="lesson-area" class="panel"></div></div>`}</section>`;
  if (!e) {
    $("#enroll").addEventListener("click", async () => {
      if (!user) return showAuth(false);
      try {
        await api(`/courses/${id}/enroll`, { method: "POST" });
        await render();
        notify("Inscripción lista. ¡Comencemos!");
      } catch (err) {
        notify(err.message, true);
      }
    });
    return;
  }
  let note = "";
  try {
    note = (await api(`/courses/${id}/notes`)).body;
  } catch (err) {
    notify(err.message, true);
  }
  function lessonPage(index) {
    const l = c.lessons[index];
    document
      .querySelectorAll("[data-lesson]")
      .forEach((n) =>
        n.classList.toggle("active", Number(n.dataset.lesson) === index),
      );
    $("#lesson-area").innerHTML =
      `<p class="eyebrow">LECCIÓN ${index + 1} DE ${c.lessons.length} · ${esc(l.type === "text" ? "LECTURA" : l.type.toUpperCase())}</p><h2>${esc(l.title)}</h2><div class="lesson-content">${esc(l.content)}</div>${l.url ? `<p><a class="button" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">Abrir recurso ${esc(l.type)} ↗</a></p>` : ""}<div class="actions"><button id="complete" class="primary">${e.completed.includes(l.id) ? "Lección completada ✓" : "Marcar como completada ✓"}</button>${index < c.lessons.length - 1 ? '<button id="next">Siguiente lección →</button>' : '<button id="next">Ir a la evaluación →</button>'}</div><hr><h3>Tu cuaderno de aprendizaje</h3><p class="small">Solo tú puedes consultar estas notas. Se guardan en el servidor.</p><label>Mis notas<textarea id="notes" maxlength="10000">${esc(note)}</textarea></label><button id="save-note">Guardar notas</button>`;
    $("#complete").disabled = e.completed.includes(l.id);
    $("#complete").addEventListener("click", async () => {
      try {
        await api(`/courses/${id}/progress`, {
          method: "POST",
          body: { lessonId: l.id },
        });
        await render();
        notify("Progreso guardado.");
      } catch (err) {
        notify(err.message, true);
      }
    });
    $("#next").addEventListener("click", () =>
      index < c.lessons.length - 1 ? lessonPage(index + 1) : quizPage(),
    );
    $("#save-note").addEventListener("click", async () => {
      try {
        note = $("#notes").value;
        await api(`/courses/${id}/notes`, {
          method: "PUT",
          body: { body: note },
        });
        notify("Notas guardadas.");
      } catch (err) {
        notify(err.message, true);
      }
    });
  }
  function quizPage() {
    document
      .querySelectorAll("[data-lesson]")
      .forEach((n) => n.classList.remove("active"));
    if (e.completed.length !== c.lessons.length) {
      $("#lesson-area").innerHTML =
        "<h2>Un paso antes de la evaluación</h2><p>Completa todas las lecciones para presentar el cuestionario.</p>";
      return;
    }
    $("#lesson-area").innerHTML =
      `<p class="eyebrow">APLICA LO QUE APRENDISTE</p><h2>Evaluación final</h2><p>Selecciona una respuesta por pregunta. Apruebas con 70 % y puedes volver a intentarlo. Se conserva tu mejor resultado.</p><form id="quiz">${c.questions.map((q, i) => `<fieldset class="quiz-question"><legend>${i + 1}. ${esc(q.prompt)}</legend>${q.options.map((o, j) => `<label><input type="radio" name="q${i}" value="${j}" required>${esc(o)}</label>`).join("")}</fieldset>`).join("")}<button class="primary">Enviar respuestas →</button></form><div id="quiz-result" aria-live="polite"></div>`;
    $("#quiz").addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = $("button", event.target);
      button.disabled = true;
      try {
        const form = new FormData(event.target);
        const r = await api(`/courses/${id}/quiz`, {
          method: "POST",
          body: {
            answers: c.questions.map((q, i) => Number(form.get("q" + i))),
          },
        });
        e = r.enrollment;
        $("#quiz-result").innerHTML =
          `<div class="panel"><h3>${r.passed ? "¡Lo lograste!" : "Sigue aprendiendo"}</h3><p>Este intento: <strong>${r.score} %</strong> · Mejor resultado: ${r.best} %</p>${r.feedback.map((f, i) => `<p>${f.correct ? "✓" : "○"} ${i + 1}. ${esc(f.explanation)}</p>`).join("")}${e.certificateId ? `<a class="button primary" href="/api/courses/${id}/certificate">Descargar certificado PDF ↓</a>` : "<p>Revisa las lecciones y vuelve a intentarlo.</p>"}</div>`;
        notify(
          r.passed
            ? "Evaluación aprobada. Tu certificado está listo."
            : "Resultado guardado. Puedes volver a intentarlo.",
        );
      } catch (err) {
        notify(err.message, true);
      } finally {
        button.disabled = false;
      }
    });
  }
  document
    .querySelectorAll("[data-lesson]")
    .forEach((n) =>
      n.addEventListener("click", () => lessonPage(Number(n.dataset.lesson))),
    );
  $("#open-quiz").addEventListener("click", quizPage);
  lessonPage(Math.min(e.completed.length, c.lessons.length - 1));
}
function dashboard() {
  if (!user) return restricted();
  const active = courses.filter((c) =>
    mine.enrollments.some((e) => e.courseId === c.id),
  );
  const certs = mine.enrollments.filter((e) => e.certificateId);
  main.innerHTML = `<section class="container"><p class="eyebrow">CADA PASO CUENTA</p><h1>Hola, ${esc(user.name.split(" ")[0])}.</h1><p>Este es tu espacio para aprender, reflexionar y volver a empezar.</p><div class="grid"><div class="stat"><strong>${active.length}</strong>Cursos inscritos</div><div class="stat"><strong>${certs.length}</strong>Certificados obtenidos</div><div class="stat"><strong>${mine.enrollments.reduce((sum, e) => sum + e.completed.length, 0)}</strong>Lecciones completadas</div></div><div class="section-head"><h2>Mi aprendizaje</h2><a href="#catalog">Explorar más cursos ↗</a></div><div class="grid">${active.map(card).join("") || '<div class="empty">Tu primera ruta te espera. <a href="#catalog">Explorar cursos →</a></div>'}</div><h2>Mis certificados</h2>${certs.length ? certs.map((e) => `<div class="panel"><strong>${esc(e.title)}</strong><p>Resultado: ${e.score} % · ${esc(dateLabel(e.completedAt))}</p><a class="button" href="/api/courses/${e.courseId}/certificate">Descargar PDF ↓</a><p class="small">Código: ${esc(e.certificateId)}</p></div>`).join("") : '<p class="empty">Al completar las lecciones y aprobar una evaluación encontrarás tu certificado aquí.</p>'}<h2>Mis intenciones de aporte</h2><p class="small">Demostración académica: estos registros no representan pagos ni suscripciones activas.</p>${mine.contributions.length ? `<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Monto COP</th><th>Frecuencia propuesta</th></tr></thead><tbody>${mine.contributions.map((c) => `<tr><td>${esc(dateLabel(c.createdAt))}</td><td>${c.amount.toLocaleString("es-CO")}</td><td>${c.frequency === "monthly" ? "Mensual" : "Única"}</td></tr>`).join("")}</tbody></table></div>` : '<p class="small">Aún no has registrado aportes.</p>'}</section>`;
}
function support() {
  main.innerHTML = `<section class="container"><p class="eyebrow">MICRO-MECENAZGO · EDUCACIÓN ABIERTA</p><h1>Hagamos crecer<br><em>el conocimiento.</em></h1><div class="two-col"><div><h2>Pequeños aportes, nuevas posibilidades.</h2><p>Queremos producir más materiales, mejorar su accesibilidad y acompañar iniciativas comunitarias. El acceso al aprendizaje no depende de tu aporte.</p><div class="panel"><h3>Transparencia desde el principio</h3><p>Este módulo es una demostración académica. Registra una intención de apoyo; no solicita tarjetas, no procesa dinero y no activa cobros recurrentes.</p><p>Los montos se expresan en pesos colombianos (COP). Puedes consultar tus registros en Mi aprendizaje.</p></div></div><form id="support-form" class="panel"><h3>Registra tu intención de apoyo</h3><label>Monto en COP<input name="amount" type="number" min="2000" max="1000000" step="1" value="5000" required></label><label>Frecuencia propuesta<select name="frequency"><option value="once">Una sola vez</option><option value="monthly">Mensual (sin cobro automático)</option></select></label><label>Un mensaje para el aula (opcional)<textarea name="message" maxlength="500" placeholder="¿Qué tema te gustaría aprender?"></textarea></label><label class="checkbox"><input type="checkbox" required>Entiendo que es una intención de aporte y no un pago.</label><button class="primary">${user ? "Registrar intención de aporte →" : "Iniciar sesión para apoyar →"}</button></form></div></section>`;
  $("#support-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!user) return showAuth(false);
    const b = $("button", e.target);
    b.disabled = true;
    try {
      const f = Object.fromEntries(new FormData(e.target));
      const r = await api("/contributions", {
        method: "POST",
        body: { ...f, amount: Number(f.amount) },
      });
      e.target.reset();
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
  main.innerHTML = `<section class="container"><p class="eyebrow">ADMINISTRACIÓN DEL AULA</p><div class="section-head"><div><h1>Haz crecer el aula.</h1><p>Gestiona los cursos, sus contenidos y el aprendizaje de la comunidad.</p></div><button id="new-course" class="primary">+ Crear curso</button></div><div class="grid"><div class="stat"><strong>${stats.users.length}</strong>Personas registradas</div><div class="stat"><strong>${stats.enrollments.length}</strong>Inscripciones</div><div class="stat"><strong>${stats.enrollments.filter((e) => e.certificateId).length}</strong>Certificados emitidos</div></div><h2>Cursos y contenidos</h2><p class="small">Editar un curso reinicia el progreso y los certificados asociados para evaluar su nueva versión.</p><div class="table-wrap"><table><thead><tr><th>Curso</th><th>Estado</th><th>Lecciones</th><th>Acciones</th></tr></thead><tbody>${courses.map((c) => `<tr><td>${esc(c.title)}</td><td>${c.published ? "Publicado" : "Borrador"}</td><td>${c.lessons.length}</td><td><button data-edit="${c.id}">Editar</button> <button data-delete="${c.id}" class="danger">Eliminar</button></td></tr>`).join("")}</tbody></table></div><div id="editor"></div><h2>Seguimiento de estudiantes</h2><div class="table-wrap"><table><thead><tr><th>Estudiante</th><th>Curso</th><th>Lecciones</th><th>Mejor nota</th><th>Certificado</th></tr></thead><tbody>${stats.enrollments.map((e) => `<tr><td>${esc(e.name)}</td><td>${esc(e.title)}</td><td>${e.completed.length}</td><td>${e.score ?? "Pendiente"}</td><td>${e.certificateId ? "Emitido" : "Pendiente"}</td></tr>`).join("") || '<tr><td colspan="5">Todavía no hay inscripciones.</td></tr>'}</tbody></table></div><h2>Comunidad</h2><div class="table-wrap"><table><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead><tbody>${stats.users.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.role === "admin" ? "Administrador" : "Estudiante"}</td></tr>`).join("")}</tbody></table></div><h2>Intenciones de apoyo</h2><p class="small">No son pagos recibidos ni ingresos confirmados.</p><div class="table-wrap"><table><thead><tr><th>Persona</th><th>Monto COP</th><th>Propuesta</th><th>Mensaje</th></tr></thead><tbody>${stats.contributions.map((c) => `<tr><td>${esc(c.name)}</td><td>${c.amount.toLocaleString("es-CO")}</td><td>${c.frequency === "monthly" ? "Mensual" : "Única"}</td><td>${esc(c.message)}</td></tr>`).join("") || '<tr><td colspan="4">Sin registros.</td></tr>'}</tbody></table></div></section>`;
  $("#new-course").addEventListener("click", () => editor());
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
    `<form id="course-form" class="panel editor"><div class="section-head"><h2>${existing ? "Editar curso" : "Nuevo curso"}</h2><button type="button" id="cancel-edit">Cerrar editor</button></div><label>Título<input name="title" value="${esc(c.title)}" required minlength="5" maxlength="120"></label><label>Descripción<textarea name="description" required minlength="30" maxlength="3000">${esc(c.description)}</textarea></label><div class="row"><label>Categoría<select name="category">${["Ambiente", "Ciudadanía", "Pensamiento crítico"].map((v) => `<option${v === c.category ? " selected" : ""}>${v}</option>`).join("")}</select></label><label>Nivel<select name="level">${["Inicial", "Intermedio"].map((v) => `<option${v === c.level ? " selected" : ""}>${v}</option>`).join("")}</select></label><label>Duración (minutos)<input name="duration" type="number" min="10" max="10000" value="${c.duration}" required></label></div><label class="checkbox"><input name="published" type="checkbox"${c.published ? " checked" : ""}>Publicar en el catálogo</label><h3>Lecciones</h3><p class="small">Publica textos y enlaces HTTPS a PDF o videos. Los archivos se alojan en el servicio de tu elección.</p><div id="lesson-editor"></div><button type="button" id="add-lesson">+ Añadir lección</button><h3>Cuestionario de selección múltiple</h3><div id="question-editor"></div><button type="button" id="add-question">+ Añadir pregunta</button><p id="editor-error" class="error" role="alert"></p><div class="actions"><button class="primary" type="submit">Guardar curso →</button></div></form>`;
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
  $("#editor").scrollIntoView({ behavior: "smooth" });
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
  main.innerHTML = `<section class="container"><p class="eyebrow">NUESTRA RAZÓN DE SER</p><h1>Aprender para<br><em>transformar juntos.</em></h1><div class="two-col"><div class="panel"><h2>Un aula para la ciudadanía</h2><p>EcoAula conecta educación ambiental, pensamiento crítico y participación democrática. Propone observar el territorio, contrastar información y diseñar acciones comunitarias verificables.</p><p>Sus rutas se relacionan con educación de calidad, sostenibilidad y derechos civiles. No exige conocimientos previos ni aportes económicos.</p></div><div class="panel"><h2>Cómo funciona</h2><ol><li>Crea una cuenta e inscríbete en una ruta.</li><li>Lee las lecciones y guarda tus notas.</li><li>Completa el cuestionario con al menos 70 %.</li><li>Descarga tu constancia PDF.</li><li>Lleva una idea a tu comunidad y evalúa sus resultados.</li></ol></div></div><div class="banner"><div><h2>Tu voz también construye el futuro.</h2><p>Empieza con una pregunta. Continúa con una acción.</p></div><a class="button light" href="#catalog">Empezar a aprender ↗</a></div></section>`;
}
async function render() {
  const version = ++renderVersion;
  main.innerHTML =
    '<section class="container"><p role="status">Preparando tu aula…</p></section>';
  try {
    const data = await api("/courses");
    let m = { enrollments: [], contributions: [] };
    if (user) m = await api("/me");
    if (version !== renderVersion) return;
    courses = data.courses;
    mine = m;
    const [page, id] = (location.hash.slice(1) || "home").split("/");
    if (page === "home") home();
    else if (page === "catalog") catalog();
    else if (page === "course" && id) await coursePage(id);
    else if (page === "dashboard") dashboard();
    else if (page === "support") support();
    else if (page === "admin") await adminPage();
    else if (page === "about") about();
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
  window.scrollTo({ top: 0, behavior: "smooth" });
});
try {
  user = (await api("/auth/me")).user;
} catch (e) {
  if (e.status !== 401) notify(e.message, true);
}
sessionUI();
await render();
