# Roles y permisos

| Operación | Visitante | Estudiante | Administrador |
|---|---|---|---|
| Listar y consultar cursos publicados | Sí | Sí | Sí |
| Ver borradores y claves del cuestionario | No | No | Sí |
| Crear, reemplazar o eliminar curso | 401 | 403 | Sí |
| Registrarse/iniciar sesión | Sí | Sí | Sí |
| Consultar perfil y cerrar su sesión | 401 | Propio | Propio |
| Inscribirse, completar lección y presentar evaluación | 401 | Propio | Propio |
| Leer y escribir notas | 401 | Propias | Propias |
| Descargar certificado | 401 | Propio, si aprobó | Propio, si aprobó |
| Registrar intención de aporte | 401 | Propia | Propia |
| Consultar sus inscripciones y aportes | 401 | Propios | Propios |
| Consultar usuarios y seguimiento general | 401 | 403 | Sí |

El frontend oculta opciones según `user.role` para mejorar la experiencia. La protección efectiva está en `backend/src/routes/api.js`: primero `auth`, después `admin`, después el controlador. Las operaciones personales siempre usan `req.user.id`; no aceptan un propietario elegido por el cliente.

401 significa falta de sesión válida (ausente, vencida o revocada). 403 significa sesión válida sin permiso, origen no permitido o prerrequisitos de aprendizaje incumplidos. Los borradores se presentan como 404 al público para no revelar su existencia.

El rol no forma parte de los datos confiados del JWT: `optionalAuth` lo obtiene de la base en cada petición. Un cambio administrativo directo de rol surte efecto en la siguiente solicitud. La interfaz puede requerir recargar para actualizar opciones, pero el servidor ya impide la operación.
