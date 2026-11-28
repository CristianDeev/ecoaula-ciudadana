# Bitácora de decisiones

Fecha de trabajo: 27 de noviembre de 2026, zona America/Bogota. GitHub puede mostrar 28 de noviembre en UTC. El usuario descartó Vercel y priorizó una entrega local sencilla.

| Decisión / problema | Solución y consecuencia |
|---|---|
| Existía EcoAula-Ambiental, un prototipo basado en localStorage | Se creó ecoaula-ciudadana como aplicación cliente-servidor independiente; no se alteró el repositorio anterior |
| La consigna exige Express y admite base de datos a elección | Se usa Express 5 y SQLite en archivo para evitar depender de Atlas y credenciales en la sustentación |
| JWT por sí solo no permite revocar logout | Se asocia jti con sesiones persistidas y expiración; el rol se consulta nuevamente |
| La edición cambia el contenido que certifica una nota | Se reinician los avances y certificados al guardar un curso; se advierte al administrador |
| Sin cuenta comercial de pasarela ni necesidad de cobros reales | Se registra intención de aporte, marcada como demostración y sin ingresos confirmados |
| Node/Git no podían crear archivos en esta carpeta de Documentos | Se ejecutaron instalación, Git y pruebas en una copia temporal; el repositorio remoto conserva las fuentes completas |
| Se abrió un formulario de GitHub antes de una interrupción | Se comprobó el estado antes de continuar y se creó una sola vez el nuevo repositorio |
| Se pidió historial por características | Se crearon ramas, commits descriptivos y PRs reales, sin atribuir revisiones a otra persona |
| Se pidió colaborador martinorti | Se envió invitación de escritura; aceptación a cargo del destinatario |

La asistencia de IA está declarada en README. No se consultó Claude porque no fue necesario para implementar los casos de uso. El contenido educativo es una introducción general y no ofrece asesoría jurídica. Las mejoras futuras posibles son pasarela con webhooks, administración de roles con auditoría, versiones de cursos sin reiniciar avances y recuperación de cuentas por correo.

La revisión de dependencias detectó una alerta de Zod 3. Se actualizó a Zod 4.6.7 y se repitieron los nueve escenarios satisfactoriamente; npm audit dejó de reportar vulnerabilidades. Se ajustó la longitud de contraseña a 72 bytes UTF-8 y se sustituyeron estilos inline por progress nativo.

Mejora visual posterior: se sustituyeron las ilustraciones de cursos por tres imágenes creadas en Google Gemini, optimizadas a cuatro archivos WebP. Se añadieron microinteracciones y animación con opción de pausa y soporte de movimiento reducido. Tag original v1.0 preservado; mejora visual v1.1.
