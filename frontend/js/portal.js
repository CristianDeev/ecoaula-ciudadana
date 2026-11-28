export function portal({
  api,
  esc,
  notify,
  getUser,
  setUser,
  sessionUI,
  main,
}) {
  const avatars = ["🌱", "🌻", "🌳", "🦋", "🐝", "🌎", "🍄", "🐢"];
  const avatarNames = {
    "🌱": "Semilla",
    "🌻": "Girasol",
    "🌳": "Árbol",
    "🦋": "Mariposa",
    "🐝": "Abeja",
    "🌎": "Planeta",
    "🍄": "Hongo",
    "🐢": "Tortuga",
  };
  const date = (v) => new Date(v).toLocaleString("es-CO");
  function bind(form, action) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const button = form.querySelector("[type=submit]");
      button.disabled = true;
      const error = form.querySelector("[role=alert]");
      if (error) error.textContent = "";
      try {
        await action(Object.fromEntries(new FormData(form)));
      } catch (e) {
        if (error) error.textContent = e.message;
        else notify(e.message, true);
      } finally {
        button.disabled = false;
      }
    });
  }
  function profile() {
    const u = getUser();
    if (!u) {
      main.innerHTML =
        '<section class="container"><h1>Tu perfil te espera</h1><p>Entra al aula para personalizarlo.</p><a class="button" href="#home">Volver al inicio</a></section>';
      return;
    }
    main.innerHTML = `<section class="container"><p class="eyebrow">Mi espacio</p><h1>Un aula con tu nombre</h1><div class="profile-summary panel"><span class="profile-avatar" aria-hidden="true">${esc(u.avatar)}</span><div><h2>${esc(u.name)}</h2><p>${u.username ? "@" + esc(u.username) : "Elige tu nombre de usuario"}</p><span class="pill">${u.role === "admin" ? "Administrador" : "Estudiante"}</span></div></div><form id="profile-form" class="panel editor"><h2>Así me presento</h2><label>Nombre completo<input name="name" required minlength="2" maxlength="80" value="${esc(u.name)}" autocomplete="name"></label><p class="small">Este nombre aparece en tus certificados.</p><label>Nombre de usuario<input name="username" required pattern="[a-z0-9_]{3,24}" minlength="3" maxlength="24" value="${esc(u.username || "")}" placeholder="ejemplo: cristian_verde" autocomplete="username"></label><p class="small">De 3 a 24 letras minúsculas, números o guion bajo. Debe ser único.</p><label>Sobre mí<textarea name="bio" maxlength="300" placeholder="¿Qué te gustaría aprender?">${esc(u.bio)}</textarea></label><fieldset><legend>Elige tu avatar</legend><div class="avatar-options">${avatars.map((a) => `<label><input type="radio" name="avatar" aria-label="${avatarNames[a]}" value="${a}" ${a === u.avatar ? "checked" : ""} required><span>${a}</span></label>`).join("")}</div></fieldset><label>Color de mi aula<select name="theme" aria-label="Color de mi aula">${[
      ["green", "Verde semilla"],
      ["sky", "Azul cielo"],
      ["purple", "Lila mariposa"],
    ]
      .map(
        ([v, t]) =>
          `<option value="${v}" ${u.theme === v ? "selected" : ""}>${t}</option>`,
      )
      .join(
        "",
      )}</select></label><label>Correo de acceso<input value="${esc(u.email)}" readonly></label><p class="small">Tu rol y el estado de acceso los administra el aula. Tu biografía y correo no se muestran a otros estudiantes.</p><p role="alert" class="error"></p><button class="primary" type="submit">Guardar mi perfil →</button></form><a class="button" href="${u.role === "admin" ? "#admin" : "#dashboard"}">Volver a mi aula</a></section>`;
    bind(document.querySelector("#profile-form"), async (d) => {
      const r = await api("/auth/profile", { method: "PUT", body: d });
      setUser(r.user);
      sessionUI();
      profile();
      notify("¡Tu perfil quedó guardado!");
    });
  }
  async function board() {
    if (!getUser()) return;
    const data = await api("/announcements");
    const announcements = data.announcements.filter((a) => a.published);
    if (location.hash !== "#dashboard") return;
    const section = document.createElement("section");
    section.className = "container announcement-board";
    section.innerHTML = `<div class="section-head"><h2>📣 El tablón del aula</h2><a class="button" href="#profile">Mi perfil</a></div>${
      announcements.length
        ? announcements
            .filter((a) => a.published)
            .map(
              (a) =>
                `<article class="panel"><span class="pill">${a.courseId ? "Aviso de tu curso" : "Para todo el aula"}</span><h3>${esc(a.title)}</h3><p class="preserve-lines">${esc(a.body)}</p><p class="small">${esc(a.author)} · ${esc(date(a.createdAt))}</p>${a.courseId ? `<a href="#course/${a.courseId}">Ir al curso →</a>` : ""}</article>`,
            )
            .join("")
        : '<p class="panel">Aquí aparecerán las novedades y orientaciones del aula.</p>'
    }`;
    main.append(section);
  }
  async function adminTools(courses) {
    const [{ users }, { announcements }, { activity }] = await Promise.all([
      api("/admin/users"),
      api("/announcements"),
      api("/admin/activity"),
    ]);
    const people = document.querySelector("#admin-users");
    if (!people) return;
    people.innerHTML = `<h2>Personas y permisos</h2><p>Busca una cuenta para cambiar su rol o su acceso. Los cambios cierran sus sesiones: deberá volver a entrar.</p><label>Buscar persona<input id="people-search" type="search" placeholder="Nombre, usuario o correo"></label><div id="people-list" class="grid"></div>`;
    function peopleList(term = "") {
      const filtered = users.filter((u) =>
        `${u.name} ${u.username || ""} ${u.email}`
          .toLowerCase()
          .includes(term.toLowerCase()),
      );
      document.querySelector("#people-list").innerHTML =
        filtered
          .map(
            (u) =>
              `<form class="panel account-card" data-user-form="${u.id}"><span class="profile-avatar" aria-hidden="true">${esc(u.avatar)}</span><h3>${esc(u.name)}</h3><p>${esc(u.email)}</p><p>${u.username ? "@" + esc(u.username) : "Sin nombre de usuario"} · ${u.active ? "Activa" : "Suspendida"}</p><label>Rol<select name="role" ${u.id === getUser().id ? "disabled" : ""}><option value="student" ${u.role === "student" ? "selected" : ""}>Estudiante</option><option value="admin" ${u.role === "admin" ? "selected" : ""}>Administrador</option></select></label><label>Acceso<select name="active" ${u.id === getUser().id ? "disabled" : ""}><option value="true" ${u.active ? "selected" : ""}>Cuenta activa</option><option value="false" ${!u.active ? "selected" : ""}>Cuenta suspendida</option></select></label>${u.id === getUser().id ? '<p class="small">Esta es tu cuenta. Conservas tus permisos.</p>' : '<p role="alert" class="error"></p><button type="submit">Guardar permisos</button>'}</form>`,
          )
          .join("") || "<p>No encontramos personas con esa búsqueda.</p>";
      document.querySelectorAll("[data-user-form]").forEach((form) => {
        if (form.dataset.userForm === getUser().id) return;
        bind(form, async (d) => {
          const u = users.find((u) => u.id === form.dataset.userForm);
          if (
            !confirm(
              `¿Cambiar los permisos de ${u.name} a ${d.role === "admin" ? "administrador" : "estudiante"} y dejar la cuenta ${d.active === "true" ? "activa" : "suspendida"}? Se cerrarán sus sesiones.`,
            )
          )
            return;
          const r = await api("/admin/users/" + u.id, {
            method: "PATCH",
            body: { role: d.role, active: d.active === "true" },
          });
          Object.assign(u, r.user);
          peopleList(document.querySelector("#people-search").value);
          notify("Permisos actualizados.");
        });
      });
    }
    peopleList();
    document
      .querySelector("#people-search")
      .addEventListener("input", (e) => peopleList(e.target.value));
    const tabs = document.querySelector(".admin-tabs");
    for (const [id, label] of [
      ["admin-announcements", "📣 Avisos"],
      ["admin-activity", "Historial"],
    ]) {
      const button = document.createElement("button");
      button.className = "button";
      button.dataset.adminTarget = id;
      button.textContent = label;
      tabs.append(button);
      button.addEventListener("click", () => {
        document
          .querySelectorAll(".admin-section")
          .forEach((s) => (s.hidden = s.id !== id));
        document
          .querySelectorAll("[data-admin-target]")
          .forEach((b) => b.setAttribute("aria-current", String(b === button)));
      });
    }
    const panel = document.createElement("section");
    panel.id = "admin-announcements";
    panel.className = "admin-section";
    panel.hidden = true;
    panel.innerHTML = `<h2>El tablón de avisos</h2><p>Publica orientaciones para toda el aula o solo para quienes estén inscritos en un curso.</p><form id="announcement-form" class="panel editor"><h3 id="announcement-heading">Nuevo aviso</h3><input name="id" type="hidden"><label>Título<input name="title" required minlength="3" maxlength="120"></label><label>Mensaje<textarea name="body" required minlength="5" maxlength="4000"></textarea></label><label>Destinatarios<select name="courseId"><option value="">Todo el aula</option>${courses.map((c) => `<option value="${c.id}">${esc(c.title)}</option>`).join("")}</select></label><label class="checkbox"><input name="published" type="checkbox" checked>Visible para estudiantes</label><p role="alert" class="error"></p><div class="actions"><button class="primary" type="submit">Guardar aviso</button><button type="reset">Limpiar formulario</button></div></form><div id="announcement-list"></div>`;
    document.querySelector(".admin-tabs").parentElement.append(panel);
    function listNotices() {
      document.querySelector("#announcement-list").innerHTML =
        announcements
          .map(
            (a) =>
              `<article class="panel"><span class="pill">${a.published ? "Publicado" : "Oculto"}</span><h3>${esc(a.title)}</h3><p class="preserve-lines">${esc(a.body)}</p><button data-notice-edit="${a.id}">Editar o cambiar visibilidad</button></article>`,
          )
          .join("") || "<p>Aún no hay avisos.</p>";
      document.querySelectorAll("[data-notice-edit]").forEach((b) =>
        b.addEventListener("click", () => {
          const a = announcements.find((a) => a.id === b.dataset.noticeEdit),
            f = document.querySelector("#announcement-form");
          for (const key of ["id", "title", "body", "courseId"])
            f.elements[key].value = a[key] || "";
          f.elements.published.checked = !!a.published;
          document.querySelector("#announcement-heading").textContent =
            "Editar aviso";
          f.scrollIntoView({ block: "start" });
        }),
      );
    }
    listNotices();
    const form = document.querySelector("#announcement-form");
    form.addEventListener(
      "reset",
      () =>
        (document.querySelector("#announcement-heading").textContent =
          "Nuevo aviso"),
    );
    bind(form, async (d) => {
      await api("/admin/announcements" + (d.id ? "/" + d.id : ""), {
        method: d.id ? "PUT" : "POST",
        body: {
          title: d.title,
          body: d.body,
          courseId: d.courseId || null,
          published: d.published === "on",
        },
      });
      announcements.splice(
        0,
        announcements.length,
        ...(await api("/announcements")).announcements,
      );
      form.reset();
      listNotices();
      notify("Aviso guardado.");
    });
    const log = document.createElement("section");
    log.id = "admin-activity";
    log.className = "admin-section";
    log.hidden = true;
    async function refreshLog() {
      const rows = (await api("/admin/activity")).activity;
      log.innerHTML = `<div class="section-head"><h2>Historial administrativo</h2><button id="refresh-log">Actualizar historial</button></div><p class="small">Registra cambios de permisos, avisos, publicación y gestión de cursos. Se muestran las últimas 100 acciones.</p>${rows.map((a) => `<article class="panel"><strong>${esc(a.action)}</strong><p>${esc(a.actor)} · ${esc(date(a.createdAt))}</p><p class="small">Referencia: ${esc(a.targetId)}</p></article>`).join("") || '<p class="panel">Todavía no hay acciones registradas.</p>'}`;
      document
        .querySelector("#refresh-log")
        .addEventListener("click", () =>
          refreshLog().catch((e) => notify(e.message, true)),
        );
    }
    panel.parentElement.append(log);
    await refreshLog();
    const report = document.createElement("a");
    report.href = "/api/admin/report.csv";
    report.className = "button primary";
    report.textContent = "Descargar seguimiento CSV ↓";
    document.querySelector("#admin-progress").prepend(report);
    document.querySelectorAll("[data-edit]").forEach((edit) => {
      const c = courses.find((c) => c.id === edit.dataset.edit);
      const b = document.createElement("button");
      b.textContent = c.published ? "Retirar del catálogo" : "Publicar";
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          const r = await api("/admin/courses/" + c.id + "/publication", {
            method: "PATCH",
            body: { published: !c.published },
          });
          c.published = r.published;
          b.textContent = c.published ? "Retirar del catálogo" : "Publicar";
          edit.closest("tr").cells[1].textContent = c.published
            ? "Publicado"
            : "Borrador";
          notify("Visibilidad actualizada. Se conserva el progreso.");
        } catch (e) {
          notify(e.message, true);
        } finally {
          b.disabled = false;
        }
      });
      edit.parentElement.append(b);
    });
  }
  return { profile, board, adminTools };
}
