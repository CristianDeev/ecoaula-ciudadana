# Roles y perfiles · v2.1

Cada persona puede abrir «Mi perfil» desde su nombre/avatar en la cabecera o Mi aprendizaje. Puede editar nombre completo (utilizado en certificados), usuario único de 3–24 letras minúsculas, números o guion bajo, biografía privada, avatar y color del aula. El acceso sigue siendo con correo y contraseña. Los nuevos registros siempre son estudiantes y se dirigen al perfil; al entrar desde Inicio, el administrador va al taller y el estudiante a Mi aprendizaje.

## Herramientas administrativas

- Cursos: crear, editar, eliminar y preparar borradores. Publicar/retirar del catálogo cambia solo visibilidad y conserva el avance. Editar contenido conserva la regla de reiniciar avance y certificados, con confirmación.
- Seguimiento: consultar inscripciones, progreso, mejores notas y certificados; exportar CSV con protección frente a fórmulas inyectadas.
- Personas: buscar por nombre, usuario o correo; asignar rol; suspender/reactivar acceso con confirmación. Los cambios revocan las sesiones del destinatario.
- Avisos: crear, editar, publicar u ocultar mensajes generales o por curso. Los estudiantes reciben en Mi aprendizaje solo avisos publicados generales y de cursos inscritos y publicados.
- Historial: últimas 100 acciones de gestión de cursos, permisos, avisos y publicación; autor, fecha y referencia. Botón para actualizar.
- Apoyos: consultar intenciones; no son cobros.

## Límites del estudiante

Solo puede editar su perfil, inscribirse en cursos publicados, completar sus propias lecciones y evaluaciones, guardar sus notas y obtener sus certificados. No accede a cuentas ajenas, reportes, borradores, respuestas correctas antes de evaluar ni herramientas de administración. El servidor exige permisos en cada petición. El perfil rechaza campos como role, active o identificadores ajenos.

Las suspensiones bloquean nuevos inicios y sesiones existentes. No se permite suspenderse ni quitarse el propio rol de administrador, y debe quedar un administrador activo. Los avatares son una selección predefinida; no se suben archivos personales.

## Actualización y pruebas

SQLite añade automáticamente profiles, announcements y audit sin borrar usuarios, cursos ni progreso. Las cuentas existentes reciben valores predeterminados hasta personalizar su perfil. Las bases de pruebas y copias de seguridad están fuera de Git.

13 pruebas de integración cubren los nueve escenarios originales más perfiles únicos, rechazo de escalamiento, autorización, avisos por inscripción, privacidad de borradores, publicación sin perder avance, CSV, auditoría, suspensión/reactivación y revocación de sesiones. En navegador se comprobó guardar y recargar un perfil, entrada diferenciada por rol, publicación de aviso, búsqueda e historial, usando una base aislada.
