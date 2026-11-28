# Rediseño v2.0: Parche Verde

El usuario pidió un cambio completo, menos corporativo, con textos más grandes, y solicitó consultar a Claude. Se compartió un resumen del proyecto público: arquitectura, funcionalidades, pantallas, clases del frontend y preferencias visuales. No se compartieron credenciales, variables de entorno ni datos privados de estudiantes.

Consulta de diseño: https://claude.ai/chat/b07e3bfa-d3d1-443d-832e-d4cd608b98e3

Claude propuso «Parche Verde»: una comunidad juvenil de aprendizaje, con tarjetas tipo sticker, bordes oscuros de 3 px, sombras duras, esquinas redondeadas y textos cotidianos. Codex implementó y verificó la propuesta en el repositorio; no se atribuyen estos cambios a aportes individuales de los estudiantes.

## Decisiones aplicadas

- Paleta: tinta #10231A, fondo #FFFBEB, verde #35E08A, amarillo #FFD43B, coral #FF6B57, cielo #7CD6FF y lila #B79CFF. El texto usa tinta oscura sobre colores claros.
- Fredoka 600 en títulos y botones; Nunito 500/800 en lectura y formularios. Fuentes locales con sus licencias SIL OFL, sin petición a Google Fonts durante la navegación.
- Texto base de 20 px en escritorio y 18 px en móvil; lectura de lecciones de 22/20 px. Botones principales de al menos 56 px. Etiquetas y ayudas legibles, sin el estilo editorial anterior.
- Inicio con una explicación en tres pasos, categorías de colores, imágenes de Gemini en marcos y llamadas a la acción directas.
- Catálogo con búsqueda grande, filtros seleccionables y tarjetas con duración, nivel y lecciones.
- Curso con mapa de lecciones plegable en móvil, avance, botones anterior/siguiente, cuaderno privado y quiz con opciones grandes y retroalimentación.
- Formulario de apoyo con montos sugeridos. Sigue siendo un registro de intención: no cobra ni programa pagos.
- Administración «El taller del aula», secciones separadas y editor numerado. Las tablas se convierten en tarjetas etiquetadas en móvil.
- Animaciones de entrada, stickers, botones y celebración al progresar. Se conserva pausa persistente y respeto por la preferencia de movimiento reducido.
- Se conservan las cuatro imágenes generadas en Gemini. Véase `imagenes-gemini.md`.

## Validación

Las nueve pruebas de integración de la API pasan. Se probó en navegador una cuenta de estudiante en una base aislada: inicio de sesión, inscripción, notas, tres lecciones, quiz aprobado con 100 %, enlaces de certificado y registro de intención de $10.000. También se comprobó el acceso del administrador, consulta del apoyo registrado, pestañas del taller y apertura del editor con sus tres secciones. Se revisó la presentación adaptable, tipografía local y etiquetas de tablas. No se alteraron los datos de la instancia principal para esas pruebas.

La API, la persistencia SQLite y las reglas del certificado conservan su funcionamiento. GitHub Pages no ejecuta este backend; la entrega funcional se inicia localmente siguiendo el README.
