# Sustentación individual

## Guion de cinco minutos

0:00–0:40: explicar cliente HTML/JS, Express y SQLite. Mostrar estructura y elección de base local.

0:40–1:50: iniciar sesión como estudiante, inscribirse, completar lecciones, responder evaluación y descargar PDF. Mostrar cuaderno propio.

1:50–2:50: cerrar sesión; entrar como admin; crear un curso con una lección y una pregunta, editarlo y eliminarlo. Explicar el aviso de reinicio al editar.

2:50–3:30: demostrar 401 sin sesión y 403 como estudiante frente a `/api/admin/stats`. Ocultar botones no es la medida de seguridad.

3:30–4:30: explicar validación, JWT/cookie, sesión revocable y un caso de prueba; hacer una modificación pequeña si el docente la solicita.

4:30–5:00: mostrar un commit propio real y responder preguntas. No atribuirse cambios que solo hizo otra persona o la herramienta.

## Preguntas de preparación

1. **Frontend/backend y CORS.** El cliente recoge datos y renderiza; Express valida, autentica, autoriza y persiste. `fetch('/api/...')` comunica JSON. Compartimos origen, por eso no habilitamos CORS. CORS regula qué orígenes pueden leer respuestas desde un navegador; no sustituye autorización.

2. **Verbos y estados.** GET lista/consulta (200), POST crea curso/usuario (201), PUT reemplaza curso/notas (200), DELETE elimina (204). 400 cuerpo inválido, 401 sin sesión, 403 sin permiso, 404 no existe, 409 correo repetido. Ver `routes/api.js` y `docs/api.md`.

3. **PUT/PATCH.** PUT representa reemplazo completo de los campos editables. PATCH es modificación parcial. El editor envía el curso completo, por eso usamos PUT y validación de todos sus campos.

4. **Recorrido de petición.** Clic Guardar → evento submit → fetch con cookie → Helmet/parser/origen/sesión → auth/admin → Zod → consulta parametrizada SQLite → JSON → aviso en interfaz. Un error atraviesa el middleware central y se muestra al usuario.

5. **Separación de responsabilidades.** Rutas describen URL y permisos; controladores aplican casos de uso; modelos consultan/serializan; middlewares resuelven asuntos transversales; configuración conecta datos. Facilita localizar cambios y probar sin iniciar el servidor HTTP real.

6. **Entidad y validación.** Curso: título, descripción, categoría, nivel, duración, publicación, lecciones y preguntas. Zod exige límites, UUIDs, cuatro opciones e índices válidos. Validar en servidor evita que una petición manipulada eluda los controles HTML.

7. **IDs incorrectos.** UUID mal formado produce 400; UUID válido inexistente produce 404. Un borrador también produce 404 para visitantes/estudiantes. Se evita revelar su existencia.

8. **Secretos.** `backend/.env`, ignorado por Git; `.env.example` contiene nombres y marcadores. Si un secreto se publica, borrarlo del último archivo no basta: revocar/rotar el secreto y sanear el historial según corresponda.

9. **Middleware y orden.** Función que recibe req/res/next y puede continuar o terminar. Orden actual: Helmet → JSON/cookies → origen/sesión opcional → rutas → auth/admin de la ruta → controlador → estáticos/404 → errores. Express ejecuta en orden de registro.

10. **Autenticación/autorización.** Login verifica identidad con bcrypt y emite sesión. `auth` exige sesión válida; `admin` exige permiso por rol. La propiedad se limita usando `req.user.id` en learning.js.

11. **JWT.** Header/payload/firma. El servidor firma HS256 con JWT_SECRET y verifica algoritmo y expiración. Payload contiene sub (usuario), jti (sesión), iat y exp; no contraseña ni datos sensibles. El contenido se puede decodificar: firma no significa cifrado.

12. **Hash y sal.** bcrypt transforma la contraseña con sal aleatoria y coste 12; se compara con `bcrypt.compare`. Evita almacenar el original y dificulta ataques precalculados. La sal está incluida en el hash; el coste vuelve más lento probar claves.

13. **OAuth.** No lo implementamos: la consigna exige un método y elegimos JWT. En Authorization Code el proveedor devuelve un código al redirect URI y el servidor lo intercambia por tokens; un client secret no debe llegar al navegador. No presentar OAuth como una función del proyecto.

14. **Almacenamiento del token.** Cookie HttpOnly, no localStorage. Reduce robo directo por JavaScript, pero XSS aún puede ejecutar acciones en el origen. SameSite y control de Origin ayudan contra CSRF; en producción se usa HTTPS y Secure.

15. **Expiración.** JWT y registro de sesión duran dos horas. Si expira, auth devuelve 401; el cliente elimina la sesión de su estado, actualiza navegación y muestra el mensaje para volver a entrar. No hay refresh automático en este MVP.

16. **Credenciales genéricas.** Evitamos indicar si falló correo o contraseña para dificultar enumeración de usuarios. Se hace comparación bcrypt incluso para un usuario inexistente usando un hash de sustitución.

17. **Matriz de permisos.** Público lee publicados; estudiante opera su aprendizaje; admin modifica cursos y ve seguimiento. Mostrar `docs/roles-y-permisos.md` y la cadena `auth, admin` en routes/api.js.

18. **401/403.** GET /auth/me sin cookie: 401. Estudiante autenticado en GET /admin/stats: 403. Ambos se prueban con Supertest.

19. **Botones ocultos.** No bastan: alguien puede enviar HTTP directamente. La API valida sesión, rol y propiedad en cada solicitud aunque no exista un botón visible.

20. **Primer administrador.** `seed.js` usa variables de entorno y asigna rol admin internamente. Registro público solo acepta name/email/password y fuerza student; enviar role produce 400. No hay promoción desde un formulario público.

21. **Cambio de rol con token vigente.** `optionalAuth` consulta usuario actual en la base, por eso el cambio de rol se aplica en la siguiente petición. Se prueba degradando el rol durante una sesión. El JWT identifica al usuario, no congela sus permisos.

22. **Interfaz por sesión/rol.** `/auth/me` proporciona perfil. `sessionUI` muestra navegación y botones; adminPage restringe la vista. La API sigue siendo la autoridad de seguridad.

23. **Errores visibles.** `api()` revisa `res.ok`, toma `error` del JSON y propaga el estado. Formularios muestran mensaje; avisos usan aria-live; páginas fallidas ofrecen reintentar. 500 oculta detalles internos.

24. **XSS.** `esc()` escapa &, <, >, comillas antes de construir HTML dinámico; los mensajes simples usan textContent. No se permite HTML enriquecido en contenidos. URL se valida como HTTPS o recurso interno conocido; CSP restringe scripts a archivos propios.

25. **Responsivo.** CSS Grid/Flex, columnas que pasan a una en móvil, tipografía con clamp, filtros flexibles, navegación adaptable y tablas con scroll horizontal. Formularios usan labels y validaciones HTML.

26. **Cinco procesos FDD.** Modelo general → lista de características → plan por característica → diseño por característica → construcción por característica. Mostrar tablas, diagrama, ramas y pruebas. Se priorizó seguridad y CRUD antes de complementos.

27. **Trazabilidad.** Ejemplo A3 Crear un curso: lista FDD → rama codex/feature-A-cursos-aprendizaje → commit feat(A1-A5,D1-D5) → POST /courses → courses.create → courseSchema → editor de frontend → prueba de CRUD.

28. **Priorización y exclusiones.** Primero requisitos obligatorios y autorización; después recorrido de aprendizaje y certificados; después notas y apoyos. Se excluyen pagos reales, MFA, correo y carga de archivos para mantener alcance local reproducible. PDF/video se enlazan.

29. **Definición de terminado.** Un caso completo persiste, valida, aplica permisos y tiene respuesta visible. Pruebas de integración con base en memoria y recorrido de navegador hasta certificado. Consultar docs/pruebas.md; no confundir pruebas aprobadas con revisión humana del compañero.

30. **Calidad.** Seguridad: hash, cookie, permisos en servidor, SQL parametrizado. Usabilidad: feedback claro y móvil. Mantenibilidad: carpetas, validadores, pruebas y documentación. Compromiso: cliente sin framework y SQLite síncrono apropiados para un MVP académico pequeño.

31. **Tercer rol.** Definir permisos en matriz; asignarlo mediante un procedimiento controlado; ampliar middlewares/rutas y navegación; crear usuario de prueba y pruebas de cada operación. No basta añadir una opción visual.

32. **Reparto y seguimiento.** Responder con el reparto que efectivamente ocurra. El arranque fue asistido desde CristianDeev; Martin fue invitado. No afirmar que hubo contribuciones individuales o seguimiento previo sin evidencia. Usar commits/PRs propios posteriores y bitácora real.

33. **Ramas y conflictos.** Hay ramas de autenticación, cursos/aprendizaje, cliente y entrega. Se integran conservando ramas y commits de merge. Si surge conflicto, revisar ambos cambios, resolver con criterio funcional y volver a probar. No inventar conflictos si no existieron.

34. **Commit propio.** Elegir uno hecho personalmente, explicar problema, cambio y verificación. Los commits generados por la herramienta están declarados como asistencia; cada estudiante debe realizar un cambio significativo que comprenda y pueda defender.

35. **Desacuerdo técnico.** Contar un desacuerdo real si existió, con opciones y criterio de resolución. Si no hubo, decirlo y explicar un tradeoff real: SQLite local vs. Atlas, cookie vs. localStorage, enlaces vs. uploads.

36. **Doble/mitad de tiempo.** Con más: revisión cruzada, versionado de cursos, accesibilidad más profunda, recuperación por correo y pasarela en sandbox. Con menos: conservar registro/login/roles/CRUD y documentación reproducible, reducir complementos sin eliminar mínimos.

## Ensayos de modificación en vivo

- Cambiar expiración: mantener coherentes `expiresIn`, cookie maxAge y expiresAt en controllers/auth.js.
- Cambiar mensaje 403: middlewares/auth.js, función admin; probar como estudiante.
- Añadir campo de curso: esquema SQL/migración, Zod, consultas, editor, detalle y pruebas. No basta escribir el campo en HTML.
- Restringir endpoint: agregar middleware por rol y actualizar matriz/pruebas; no quitar solo el botón.

No memoricen las respuestas sin abrir los archivos: localicen cada función, sigan una petición y repitan el cambio con el proyecto ejecutándose.
