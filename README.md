# EcoAula Ciudadana

Aula virtual de educación ambiental, pensamiento crítico y participación democrática. Proyecto final de Programación Web, grupo POW03, 2026. Cliente HTML/CSS/JavaScript y API REST Node.js + Express.

## Integrantes y autoría

| Integrante | GitHub | Rol en la entrega |
|---|---|---|
| Cristian Camilo Arboleda | CristianDeev | Propietario del repositorio y responsable de integrar, validar y sustentar la entrega |
| Martin Mauricio Ortiz | martinorti | Colaborador invitado; responsable de revisar, realizar su aporte verificable y sustentar la entrega |

El desarrollo inicial fue realizado con asistencia de Codex desde la cuenta del propietario. Los commits existentes no demuestran por sí solos contribuciones individuales de ambos estudiantes. No se han simulado autores ni revisiones cruzadas. Cada integrante debe estudiar el código, realizar cambios significativos con su cuenta y explicar su trabajo. Véase `docs/trabajo-en-equipo.md`.

## Funcionalidades

- Registro, inicio de sesión, perfil autenticado y cierre de sesión revocable.
- Dos roles: estudiante y administrador; permisos aplicados en el servidor.
- Catálogo con búsqueda y filtros; CRUD completo de cursos y publicación de borradores.
- Editor visual de lecciones de texto y enlaces HTTPS a PDF/video; cuestionarios de cuatro opciones.
- Inscripción, progreso persistente por lección y cuaderno privado por usuario/curso.
- Evaluación corregida en el servidor, retroalimentación y conservación de la mejor nota.
- Certificado PDF al completar las lecciones y aprobar con al menos 70 %.
- Panel de administración con usuarios, inscripciones, resultados y apoyos propuestos.
- Micro-mecenazgo académico: registro de intención de aporte única o mensual en COP, sin cobro ni tarjeta. No es una pasarela de pagos.
- Tres cursos iniciales, recursos y diseño adaptable a móviles.
- Perfil editable: nombre, usuario único, biografía privada, ocho avatares y tres colores.
- Gestión de roles, suspensión/reactivación, avisos generales o por curso, publicación sin reiniciar avance, CSV e historial. Véase `docs/roles-y-perfiles.md`.

## Requisitos

Node.js **22.16 o superior de la rama 22** (recomendado para reproducir las pruebas), npm, Git y un navegador moderno. No requiere instalar un servidor de base de datos. `node:sqlite` puede mostrar una advertencia experimental en Node 22; no impide su funcionamiento.

## Instalación desde un equipo limpio

Ejecutar en una carpeta de desarrollo donde Node y Git tengan permiso de escritura:

```sh
git clone https://github.com/CristianDeev/ecoaula-ciudadana.git
cd ecoaula-ciudadana
git checkout v2.1
npm ci
node scripts/setup.mjs
npm run seed
npm start
```

Abrir **http://localhost:3000**. No abrir `index.html` directamente ni usar Live Server: el mismo Express sirve el cliente y `/api`. El script de configuración crea `backend/.env` con secretos aleatorios locales; si el archivo existe, lo conserva.

En Windows se puede usar PowerShell. Si una política bloquea `npm.ps1`, usar `npm.cmd` con los mismos argumentos. Si aparecen errores ENOENT al crear archivos en Documentos, clonar en otra carpeta de desarrollo permitida, por ejemplo una carpeta propia bajo `%LOCALAPPDATA%`. No es necesario desactivar las protecciones del equipo.

## Usuarios de prueba y primer administrador

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@ecoaula.local | Valor de `SEED_ADMIN_PASSWORD` en tu `backend/.env` |
| Estudiante | estudiante@ecoaula.local | Valor de `SEED_STUDENT_PASSWORD` en tu `backend/.env` |

Las contraseñas se generan de forma única por instalación. Consulta el archivo local y no lo publiques. El administrador se crea exclusivamente con `npm run seed`, no desde el registro público. La semilla es idempotente: no duplica usuarios ni cursos y no reemplaza contraseñas existentes. El registro siempre crea estudiantes y rechaza el campo `role`.

También puedes copiar `backend/.env.example` a `backend/.env` y completar los valores manualmente. `JWT_SECRET` debe ser aleatorio, tener al menos 32 caracteres y no usar el marcador de ejemplo. Las contraseñas de semilla necesitan al menos 10 caracteres. La semilla exige ambas contraseñas.

## Configuración

| Variable | Uso |
|---|---|
| PORT | Puerto local; por defecto 3000 |
| NODE_ENV | `development` local; `production` activa cookie Secure y requiere HTTPS |
| JWT_SECRET | Firma HS256; secreto aleatorio, solo servidor |
| DATABASE_PATH | Archivo SQLite; por defecto `data/ecoaula.sqlite` |
| APP_ORIGIN | Origen permitido para mutaciones; debe coincidir con la URL usada en el navegador |
| SEED_ADMIN_PASSWORD | Contraseña del administrador inicial |
| SEED_STUDENT_PASSWORD | Contraseña del estudiante inicial |

Si cambias `PORT`, cambia también `APP_ORIGIN`. Usar `localhost`, no alternarlo con `127.0.0.1`. El servidor escucha solo en loopback para la demostración local. Para desarrollo con reinicio automático: `npm run dev`.

## Persistencia y arquitectura

SQLite almacena usuarios, sesiones, cursos, inscripciones, notas y aportes en disco. Se eligió porque la consigna permite base de datos a elección y la entrega prioriza ejecución local reproducible sin Atlas, red ni credenciales externas. Las relaciones usan claves foráneas, unicidad y consultas parametrizadas. Lecciones y preguntas se guardan como JSON validado dentro del curso. Una migración futura a MongoDB exigiría reemplazar la capa de persistencia, no solo configurar una URI.

```text
backend/src/config/       conexión y esquema SQLite
backend/src/controllers/ casos de uso de cuentas, cursos y aprendizaje
backend/src/middlewares/  autenticación, rol y control de origen
backend/src/models/       consultas y serialización de entidades
backend/src/routes/       rutas y cadena de permisos
backend/src/utils/        validación y errores HTTP
backend/test/             pruebas de integración con SQLite en memoria
frontend/                 cliente web sin framework
scripts/                  preparación de configuración local
docs/                     FDD, modelo, API, permisos y sustentación
```

Express ejecuta middleware en orden; aquí se aplican Helmet, JSON/cookies, control de origen, sesión opcional, rutas con permisos, estáticos y errores. [Referencia oficial de Express](https://expressjs.com/en/guide/using-middleware/). La persistencia usa `DatabaseSync` del módulo incluido en Node. [Referencia de SQLite en Node](https://nodejs.org/docs/latest-v22.x/api/sqlite.html).

## Seguridad y decisiones

Las contraseñas usan bcrypt con coste 12. JWT contiene identificador de usuario, sesión y expiración de dos horas; el servidor valida también la sesión en la base de datos y consulta el rol actual. Logout elimina la sesión: un token copiado deja de funcionar. La cookie es HttpOnly y SameSite=Strict; no se guardan tokens en localStorage. Se valida el origen de mutaciones, se limita el acceso a login/registro y se escapa el contenido mostrado en HTML. Las respuestas públicas no incluyen hashes ni respuestas correctas del cuestionario.

Editar un curso reinicia progreso, nota y certificados del curso para evitar acreditar una versión distinta. El administrador recibe una advertencia antes de guardar. Eliminarlo borra inscripciones y notas asociadas. Los PDFs se generan solo para el propietario de la inscripción aprobada. No se ofrecen recuperación de contraseña por correo, MFA, cobros reales, carga binaria de archivos ni acreditación oficial; PDF/video se publican mediante enlaces. Son límites deliberados de este MVP local.

## Pruebas

```sh
npm test
```

Las pruebas usan base en memoria, usuarios aislados y no modifican los datos de demostración. Verifican autenticación, hashes, rol impuesto, 401/403, CRUD y validación, borradores, aislamiento por usuario, prerrequisitos de evaluación, mejor nota, bytes PDF, notas, aportes, reinicio por edición y revocación. GitHub Actions ejecuta `npm ci` y `npm test` en cada push y PR.

Prueba manual sugerida: registrarse → inscribirse → leer y completar lecciones → responder evaluación → descargar certificado → cerrar sesión → ingresar como admin → crear/editar/eliminar un curso → intentar la misma operación como estudiante y observar 403. Véase `docs/pruebas.md`.

## Entrega y documentación

- `docs/lista-de-caracteristicas.md`: FDD y trazabilidad.
- `docs/modelo-general.md`: diagrama de entidades y recorrido de solicitudes.
- `docs/roles-y-permisos.md`: matriz de autorización.
- `docs/api.md`: contrato REST y ejemplos.
- `docs/sustentacion.md`: respuestas a las 36 preguntas y guion de cinco minutos.
- `docs/bitacora.md`: decisiones y límites del proceso.
- `docs/entrega-moodle.md`: texto de entrega.

El tag de la entrega original es **v1.0** y se conserva. **v1.1** incorporó imágenes de Gemini y animaciones accesibles. **v2.0** transforma toda la interfaz con el concepto comunitario «Parche Verde», siguiendo la asesoría de diseño solicitada a Claude: letras grandes, colores vivos, tarjetas tipo sticker y navegación móvil. Véase `docs/rediseno-claude.md`. Se conserva una rama por conjunto de características con PRs. Las revisiones por otro estudiante deben hacerse de verdad; una integración realizada por el propietario no equivale a revisión cruzada.

No se requiere hosting. GitHub Pages no ejecuta Express ni SQLite; por eso la aplicación completa se entrega para ejecución local. El repositorio es público y permite al docente consultar el código sin una invitación privada. No se ha enviado nada a Moodle automáticamente.
