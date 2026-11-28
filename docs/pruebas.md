# Verificación

## Automatizada

Ejecutar `npm ci` y `npm test`. Nueve escenarios de integración, con múltiples aserciones HTTP cada uno:

1. 401 sin sesión y 403 ante origen externo.
2. Validación de registro, rechazo de role, cookie HttpOnly y hash de contraseña.
3. Login genérico y perfil sin contraseña.
4. CRUD protegido, cuerpo inválido, IDs 400/404 y ocultación de claves del quiz.
5. Inscripción, lecciones previas y aislamiento del avance de otra persona.
6. Corrección en servidor, nota mínima, PDF y conservación de mejor resultado.
7. Notas privadas y aportes validados sin cobro.
8. Edición reinicia acreditación, borradores privados y eliminación en cascada.
9. Rol consultado de nuevo y token invalidado tras logout.

Los tests importan app.js, no server.js, usan SQLite en memoria y no tocan la base de demostración. La prueba PDF valida Content-Type y firma `%PDF`; la inspección de su presentación se registra separadamente cuando se realiza. No equivale a una auditoría de seguridad.

## Navegador

Recorrido verificado durante la preparación: crear cuenta → abrir curso → inscribirse → completar sus tres lecciones → contestar dos preguntas → resultado 100 % → enlace de certificado listo. La interfaz se inspeccionó en ancho móvil y se comprobó el estado persistente del progreso.

Para repetir con los datos de semilla:

| Paso | Resultado esperado |
|---|---|
| Registro con contraseña corta | Validación visible antes de enviar |
| Login incorrecto | Credenciales inválidas, sin revelar qué dato falló |
| Catálogo: buscar una palabra y elegir categoría | Lista y contador se actualizan; vacío si no hay coincidencias |
| Intentar evaluación antes de terminar | Mensaje de completar lecciones |
| Guardar nota, recargar y abrir curso | Nota recuperada del servidor |
| Terminar lecciones y aprobar | Resultado y descarga del PDF |
| Cerrar sesión y volver a una sección personal | Invitación a iniciar sesión |
| Admin: crear borrador con texto, enlace PDF/video y pregunta | Se guarda, solo admin lo consulta |
| Admin: publicar curso | Disponible en catálogo |
| Estudiante: abrir administración | Vista de acceso restringido; API devuelve 403 |
| Admin: editar curso con inscripciones | Advierte reinicio, progreso vuelve a cero |
| Admin: eliminar curso | Confirmación y desaparición del catálogo y dependencias |
| Registrar intención de apoyo | Mensaje de que no hubo cobro; registro en dashboard |
| Móvil 390 px / escritorio 1440 px | Sin pérdida de contenido; tablas permiten scroll |

## Reproducibilidad

Clonar en una carpeta limpia, hacer checkout de v1.0 y seguir solo README. La configuración se genera localmente, se siembran usuarios/cursos y se inicia Express. Verificar `/api/health`, abrir catálogo y ejecutar pruebas. Revisar que `git status --short` no muestre .env, SQLite o node_modules (se ignoran). Nunca adjuntar el archivo de secretos a una incidencia.

Verificación adicional: certificados normal y con nombre/título largos renderizados con Poppler, ambos de una página sin solapamientos; ficha de campo PDF de una página inspeccionada. Diseño comprobado con viewport 1440 x 1000 y 390 x 844: ancho de contenido no supera al viewport. Dependencias actualizadas: npm audit sin vulnerabilidades reportadas al cierre.

Panel administrativo verificado en navegador: login de admin de prueba y creación de curso en borrador con lección y cuestionario. Se corrigió la validación HTML del campo de recurso interno PDF para permitir editar cursos de la semilla sin bloquear el formulario.

Instalación limpia efectuada desde GitHub sobre el commit c490121: npm ci, setup, semilla y npm test completados; health 200, frontend 200 y tres cursos comprobados con servidor en puerto temporal. La copia local de demostración quedó en una carpeta de desarrollo fuera de Documentos para evitar la restricción de escritura detectada.

Actualización visual v1.1: cuatro recursos WebP cargados correctamente; pausa de animaciones comprobada (animation-name none), reactivación, menú activo y búsqueda del catálogo verificados en navegador. Las nueve pruebas de integración continúan pasando.
