# Modelo general

```mermaid
erDiagram
 USERS ||--o{ SESSIONS : mantiene
 USERS ||--o{ ENROLLMENTS : inscribe
 COURSES ||--o{ ENROLLMENTS : recibe
 USERS ||--o{ NOTES : escribe
 COURSES ||--o{ NOTES : contextualiza
 USERS ||--o{ CONTRIBUTIONS : propone
 USERS {
  string id PK
  string name
  string email UK
  string password "hash bcrypt"
  string role "student o admin"
  string createdAt
 }
 COURSES {
  string id PK
  string title
  string description
  string category
  string level
  integer duration
  boolean published
  json lessons "id, title, type, content, url opcional"
  json questions "id, prompt, options, answer, explanation"
  string createdAt
 }
 ENROLLMENTS {
  string userId PK,FK
  string courseId PK,FK
  json completed "IDs de lecciones"
  integer score "mejor resultado"
  string certificateId UK
  string completedAt
 }
 SESSIONS {
  string id PK
  string userId FK
  integer expiresAt
 }
 NOTES {
  string userId PK,FK
  string courseId PK,FK
  string body
 }
 CONTRIBUTIONS {
  string id PK
  string userId FK
  integer amount "COP, sin cobro"
  string frequency "once o monthly"
  string message
  string createdAt
 }
```

Lecciones y preguntas son objetos de valor contenidos en el curso y validados por Zod. Cada lección y pregunta tiene UUID único dentro del curso. Inscripciones y notas tienen clave compuesta, de modo que no se duplican para una persona/curso. El borrado de curso elimina dependencias con `ON DELETE CASCADE`.

```mermaid
sequenceDiagram
 actor Persona
 participant UI as Cliente HTML/JS
 participant API as Express
 participant Auth as Middleware de sesión y rol
 participant DB as SQLite
 Persona->>UI: Guardar un curso
 UI->>API: PUT /api/courses/:id + cookie
 API->>Auth: Verificar JWT y sesión
 Auth->>DB: Obtener sesión y usuario actuales
 DB-->>Auth: Usuario y rol
 Auth-->>API: Permitir administrador o 401/403
 API->>API: Validar cuerpo con Zod
 API->>DB: Actualizar curso y reiniciar progreso
 DB-->>API: Cambio persistido
 API-->>UI: JSON 200 o error HTTP
 UI-->>Persona: Confirmación o mensaje visible
```
