# Lista FDD y trazabilidad

Responsable de integración inicial: Cristian Camilo Arboleda (asistido por Codex). Revisor propuesto: Martin Mauricio Ortiz. Esta asignación no constituye evidencia de revisión ni autoría individual. Estado funcional describe el código, no la aceptación académica del equipo.

| ID | Característica (acción + resultado + objeto) | Conjunto | Responsable inicial | Estado | Rama / código |
|---|---|---|---|---|---|
| A1 | Listar los cursos publicados del catálogo | Cursos | Cristian | Implementada | codex/feature-A-cursos-aprendizaje · controllers/courses.js |
| A2 | Consultar el detalle de un curso | Cursos | Cristian | Implementada | Misma rama · detail |
| A3 | Crear un curso con lecciones y preguntas | Cursos | Cristian | Implementada | Misma rama · create |
| A4 | Modificar los datos y contenidos de un curso | Cursos | Cristian | Implementada | Misma rama · update |
| A5 | Eliminar un curso y sus dependencias | Cursos | Cristian | Implementada | Misma rama · remove |
| B1 | Registrar una cuenta de estudiante | Autenticación | Cristian | Implementada | codex/feature-B-autenticacion · controllers/auth.js |
| B2 | Iniciar la sesión de un usuario | Autenticación | Cristian | Implementada | Misma rama · login |
| B3 | Consultar el perfil del usuario autenticado | Autenticación | Cristian | Implementada | Misma rama · models/store.js y routes/api.js |
| B4 | Cerrar y revocar la sesión de un usuario | Autenticación | Cristian | Implementada | Misma rama · logout |
| C1 | Restringir las mutaciones de cursos al administrador | Autorización | Cristian | Implementada | codex/feature-B-autenticacion · middlewares/auth.js |
| C2 | Restringir los datos de aprendizaje a su propietario | Autorización | Cristian | Implementada | codex/feature-A-cursos-aprendizaje · controllers/learning.js |
| C3 | Adaptar las opciones de la interfaz al rol del usuario | Autorización | Cristian | Implementada | codex/feature-C-cliente-web · frontend/js/app.js |
| D1 | Inscribir al estudiante en un curso | Aprendizaje | Cristian | Implementada | Rama A · enroll |
| D2 | Guardar el avance de las lecciones del estudiante | Aprendizaje | Cristian | Implementada | Rama A · progress |
| D3 | Calificar las respuestas del cuestionario del curso | Aprendizaje | Cristian | Implementada | Rama A · quiz |
| D4 | Generar el certificado del estudiante aprobado | Aprendizaje | Cristian | Implementada | Rama A · certificate |
| D5 | Guardar las notas privadas del estudiante | Aprendizaje | Cristian | Implementada | Rama A · getNote/saveNote |
| E1 | Publicar los contenidos de texto, PDF y video del curso | Contenidos | Cristian | Implementada (enlaces para PDF/video) | Ramas A y C · editor y courseSchema |
| E2 | Consultar el seguimiento general del aula | Administración | Cristian | Implementada | Rama A · stats |
| F1 | Registrar la intención de apoyo económico del usuario | Sostenibilidad | Cristian | Implementada, sin cobros | Rama A · contribute |
| Q1 | Verificar los permisos y recorridos de la API | Calidad | Cristian | Pruebas automatizadas | codex/entrega-documentacion-pruebas · backend/test |

## Aplicación de los cinco procesos FDD

1. Desarrollar modelo general: identificar usuario, curso, inscripción, sesión, nota y aporte; registrar relaciones en modelo-general.md.
2. Construir lista de características: formular las operaciones de la tabla con identificadores y conjuntos.
3. Planear por característica: priorizar B/C (seguridad), A (CRUD), D (aprendizaje), E/F (complementos), Q (verificación y entrega).
4. Diseñar por característica: definir contrato HTTP, validaciones, rol requerido y vista asociada.
5. Construir por característica: implementar controlador y cliente, ejecutar pruebas, hacer commit en rama y abrir PR.

## Criterio de terminación

Datos persistidos, validación en servidor, permisos probados, interfaz conectada, errores visibles y documentación actualizada. Una característica no se considera revisada por otro integrante hasta que exista revisión humana verificable.

Consultar los PR #1 (B/C), #2 (A/D/E/F), #3 (cliente C) y el PR de entrega. Las ramas se conservan después de integrar para que el proceso sea visible. Usar `git log --graph --oneline --all` para recorrer los commits reales; no se inventan fechas ni autores.
