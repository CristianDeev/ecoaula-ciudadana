# API REST v1

Base local: `http://localhost:3000/api`. JSON UTF-8 salvo certificado PDF. Cookie `session` HttpOnly/SameSite=Strict; las herramientas de API deben conservar las cookies. `Authorization: Bearer TOKEN` también se admite para diagnóstico si se dispone de un token válido; login no expone el token en JSON.

Todas las operaciones mutables reciben `Content-Type: application/json`. El frontend usa `fetch` del mismo origen. No se necesita CORS porque cliente y API comparten servidor; orígenes externos en mutaciones reciben 403. Para separar despliegues habría que configurar lista CORS y revisar cookies/CSRF.

## Contrato de errores

```json
{"error":"Esta acción requiere el rol de administrador."}
```

400 validación/UUID/cuerpo JSON incorrecto; 401 sesión ausente, inválida o revocada/credenciales incorrectas; 403 rol u origen no autorizado o requisito de aprendizaje no cumplido; 404 curso/ruta inexistente o borrador oculto; 409 correo duplicado; 413 cuerpo mayor de 1 MB; 429 límite de intentos; 500 error inesperado sin detalle interno.

## Endpoints

| Método | Ruta | Autenticación / rol | Petición | Respuesta exitosa |
|---|---|---|---|---|
| GET | /health | Pública | Sin cuerpo | 200 `{"status":"ok"}` |
| POST | /auth/register | Pública | name, email, password | 201 `{"user":{...}}` + cookie |
| POST | /auth/login | Pública | email, password | 200 `{"user":{...}}` + cookie |
| GET | /auth/me | Cualquier sesión | Sin cuerpo | 200 `{"user":{...}}` |
| POST | /auth/logout | Cualquier sesión | Sin cuerpo | 204 sin cuerpo; cookie eliminada y jti revocado |
| GET | /courses | Pública | Sin cuerpo | 200 `{"courses":[...]}`; admin incluye borradores |
| GET | /courses/:id | Pública; admin para borrador | UUID en ruta | 200 `{"course":{...}}` |
| POST | /courses | Admin | Objeto Curso completo | 201 `{"course":{...}}` |
| PUT | /courses/:id | Admin | Objeto Curso completo | 200 `{"course":{...},"message":"..."}` |
| DELETE | /courses/:id | Admin | UUID en ruta | 204 sin cuerpo |
| GET | /me | Cualquier sesión | Sin cuerpo | 200 `{"enrollments":[...],"contributions":[...]}` propios |
| POST | /courses/:id/enroll | Cualquier sesión | Sin cuerpo | 201 `{"enrollment":{...}}` propia; no duplica |
| POST | /courses/:id/progress | Sesión inscrita | `{"lessonId":"UUID"}` | 200 `{"enrollment":{...}}` |
| POST | /courses/:id/quiz | Sesión inscrita, lecciones completas | `{"answers":[0,1,2]}` | 200 score, best, passed, feedback, enrollment |
| GET | /courses/:id/certificate | Sesión inscrita y aprobada | Sin cuerpo | 200 application/pdf, attachment |
| GET | /courses/:id/notes | Sesión inscrita | Sin cuerpo | 200 `{"body":"Mis notas"}` propia |
| PUT | /courses/:id/notes | Sesión inscrita | `{"body":"Mis notas"}` | 200 `{"message":"Notas guardadas."}` |
| POST | /contributions | Cualquier sesión | amount, frequency, message | 201 id y mensaje; no cobra |
| GET | /admin/stats | Admin | Sin cuerpo | 200 users, enrollments, contributions |

Login y registro comparten un límite de 30 solicitudes por dirección cada 15 minutos. Las pruebas automatizadas usan menos intentos.

## Cuentas

```http
POST /api/auth/register
Content-Type: application/json

{"name":"Ana Pérez","email":"ana@example.com","password":"UnaClaveDePrueba123!"}
```

```json
{"user":{"id":"UUID","name":"Ana Pérez","email":"ana@example.com","role":"student","createdAt":"2026-11-28T03:00:00.000Z"}}
```

`role` no es aceptado en registro. Nombre 2–80 caracteres, email válido hasta 254, contraseña 10–72 caracteres y máximo 72 bytes UTF-8. Email se normaliza a minúsculas. Perfil y login devuelven la misma forma `user` sin hash.

```http
POST /api/auth/login
Content-Type: application/json

{"email":"ana@example.com","password":"UnaClaveDePrueba123!"}
```

La contraseña incorrecta y el usuario inexistente reciben `401 {"error":"Credenciales inválidas."}`. Cerrar sesión con POST invalida esa sesión incluso si alguien conserva una copia del token.

## Objeto Curso

```json
{
  "title":"Agua y comunidad",
  "description":"Un recorrido para observar el territorio y diseñar acciones comunitarias de cuidado del agua.",
  "category":"Ambiente",
  "level":"Inicial",
  "duration":60,
  "published":true,
  "lessons":[{
    "id":"ad709861-aef0-4d3d-b908-22888cdb065c",
    "title":"Observar el territorio",
    "type":"text",
    "content":"Identifica una fuente de agua de tu comunidad y registra las actividades que podrían afectarla."
  }],
  "questions":[{
    "id":"599b63ae-0108-44e1-a6de-13c9666d39d5",
    "prompt":"¿Cuál es el primer paso de un diagnóstico?",
    "options":["Observar y escuchar","Compartir rumores","Omitir datos","Decidir sin investigar"],
    "answer":0,
    "explanation":"Observar y escuchar permite formular preguntas basadas en el contexto."
  }]
}
```

POST asigna `id` del curso y `createdAt`. PUT reemplaza todos los campos editables del curso, por eso se eligió PUT en vez de PATCH; exige el mismo esquema completo y reinicia el progreso del curso. `id` y `createdAt` no se envían en el cuerpo.

Validación: título 5–120, descripción 30–3000, categoría Ambiente/Ciudadanía/Pensamiento crítico, nivel Inicial/Intermedio, duración entera 10–10000 minutos. Entre 1 y 40 lecciones y 1 y 30 preguntas. Lección: título 3–120, contenido 20–20000, tipo text/pdf/video. PDF y video exigen URL HTTPS (también se admiten recursos locales propios bajo `/api/resources/`). No se carga un archivo binario: se publica un enlace. Pregunta: enunciado 10–500, exactamente cuatro opciones no vacías hasta 300, índice correcto 0–3 y explicación 5–1000. UUIDs únicos dentro de cada colección del curso. El servidor rechaza campos extra del curso.

Respuesta pública: preguntas sin `answer` y sin `explanation`; el administrador sí ve esos campos para editar. Los borradores no aparecen en la lista pública.

## Aprendizaje

Inscribirse con `POST /courses/UUID/enroll` no requiere cuerpo. La inscripción usa el usuario de la sesión, no un userId enviado por el navegador.

```json
{"enrollment":{"userId":"UUID","courseId":"UUID","completed":[],"score":null,"certificateId":null,"completedAt":null}}
```

Completar lección: `POST /courses/UUID/progress` con `{"lessonId":"ad709861-aef0-4d3d-b908-22888cdb065c"}`. Solo admite lecciones del curso, evita duplicados y devuelve la inscripción actualizada.

Cuestionario: `POST /courses/UUID/quiz` con `{"answers":[0]}` para un cuestionario de una pregunta. La longitud debe coincidir exactamente; cada valor es un índice 0–3. No se aceptan notas calculadas por el cliente.

```json
{"score":100,"best":100,"passed":true,"feedback":[{"correct":true,"explanation":"Observar y escuchar permite formular preguntas basadas en el contexto."}],"enrollment":{"userId":"UUID","courseId":"UUID","completed":["ad709861-aef0-4d3d-b908-22888cdb065c"],"score":100,"certificateId":"UUID","completedAt":"2026-11-28T03:00:00.000Z"}}
```

`score` es el intento actual, `best` la mejor nota conservada. `passed` corresponde al intento actual; la inscripción conserva el certificado de un intento aprobado anterior. Se requieren todas las lecciones y mejor nota al menos 70 para descargar PDF. El certificado es una constancia educativa sin valor de título oficial.

Notas: GET devuelve `{"body":""}` si aún no existen. PUT admite hasta 10000 caracteres y reemplaza las notas propias. Otro usuario no puede leerlas ni elegir el propietario.

`GET /me` añade a cada inscripción `title` y `total` de lecciones. Sus aportes incluyen id, amount, frequency, message y createdAt. No devuelve datos de otras personas.

## Micro-mecenazgo

```http
POST /api/contributions
Content-Type: application/json

{"amount":5000,"frequency":"once","message":"Me gustaría un curso sobre residuos."}
```

```json
{"id":"UUID","message":"Intención de aporte registrada. No se ha realizado ningún cobro."}
```

COP entero 2000–1000000, frequency `once` o `monthly`, message hasta 500 caracteres. `monthly` es una preferencia propuesta, no una suscripción activada. No hay campos de tarjeta, cuenta bancaria ni estado de pago confirmado.

## Administración

`GET /admin/stats` devuelve usuarios sin hash, inscripciones con nombre/título y lista de intenciones de aporte con nombre. Solo administrador. Ejemplo abreviado:

```json
{"users":[{"id":"UUID","name":"Ana Pérez","email":"ana@example.com","role":"student","createdAt":"..."}],"enrollments":[{"userId":"UUID","courseId":"UUID","completed":[],"score":null,"certificateId":null,"completedAt":null,"name":"Ana Pérez","title":"Agua y comunidad"}],"contributions":[]}
```

## Recursos de ejemplo

`GET /resources/guia-territorio.pdf` es público y genera una ficha PDF propia para una actividad de observación comunitaria. Las lecciones con video enlazan a material externo; la disponibilidad del proveedor requiere Internet. Los textos, evaluación y certificados funcionan localmente.

## Recorrido con curl

Sustituir la contraseña por la definida localmente; no publicar comandos que contengan claves reales.

```sh
curl -i http://localhost:3000/api/health
curl -i http://localhost:3000/api/auth/me
curl -c cookies.txt -H "Content-Type: application/json" -d '{"email":"estudiante@ecoaula.local","password":"CLAVE_LOCAL"}' http://localhost:3000/api/auth/login
curl -b cookies.txt http://localhost:3000/api/courses
curl -b cookies.txt http://localhost:3000/api/admin/stats
curl -b cookies.txt -X POST http://localhost:3000/api/auth/logout
```

En PowerShell usar `curl.exe` y ajustar comillas si es necesario; la colección de pruebas Supertest evita diferencias de shell. El archivo de cookies es una credencial local y debe eliminarse tras la demostración, nunca agregarse al repositorio.

## Perfiles y administración (v2.1)

| Método | Ruta | Acceso | Contrato |
|---|---|---|---|
| PUT | /auth/profile | Sesión propia | name, username, bio, avatar, theme; devuelve user |
| GET | /announcements | Sesión | Avisos visibles según rol e inscripción |
| GET | /admin/users | Admin | Cuentas y estado, sin contraseñas |
| PATCH | /admin/users/:id | Admin | role (admin/student), active (boolean); revoca sesiones |
| POST | /admin/announcements | Admin | title, body, courseId (UUID/null), published (boolean) |
| PUT | /admin/announcements/:id | Admin | Mismos campos; actualiza aviso |
| PATCH | /admin/courses/:id/publication | Admin | published; conserva progreso |
| GET | /admin/activity | Admin | Últimas 100 acciones |
| GET | /admin/report.csv | Admin | CSV de seguimiento |

Avatar: 🌱/🌻/🌳/🦋/🐝/🌎/🍄/🐢. Tema: green/sky/purple. Username único de 3–24 letras minúsculas, números o guion bajo. Véase roles-y-perfiles.md para permisos y restricciones.
