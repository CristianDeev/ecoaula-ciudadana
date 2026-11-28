# Imágenes y movimiento de EcoAula

Las fotografías conceptuales fueron generadas con Google Gemini el 27 de noviembre de 2026 desde la sesión del propietario, a petición del usuario. No representan personas reales ni documentan actividades reales del proyecto. No se usó el generador de imágenes de OpenAI ni Google Flow para estos archivos.

Conversación de origen: https://gemini.google.com/app/222193cb136c74b1 (requiere acceso a la cuenta propietaria).

| Archivo local | Uso | Instrucción de generación |
|---|---|---|
| frontend/assets/gemini-territorio.webp | Portada | Fotografía editorial horizontal, río transparente entre montañas andinas y bosque tropical, luz dorada de amanecer, jóvenes latinoamericanos con cuaderno de campo; paleta salvia/esmeralda, sin textos ni logos. |
| frontend/assets/gemini-ambiente.webp | Curso de ambiente | Versión optimizada de la misma imagen del territorio. |
| frontend/assets/gemini-ciudadania.webp | Curso de ciudadanía | Cuatro jóvenes adultos latinoamericanos conversan en una huerta comunitaria colombiana, cuadernos y mapa del barrio, luz suave y fotografía documental cálida, sin texto ni logos. |
| frontend/assets/gemini-pensamiento.webp | Curso de pensamiento crítico | Mesa de madera con cuaderno de campo, hojas, lupa, tableta con gráfico abstracto y manos comparando observaciones; jardín de fondo, luz cálida, sin texto ni logos. |

Se descargaron los originales de Gemini y se optimizaron a WebP para servirlos localmente, sin depender de enlaces temporales del proveedor. Las ilustraciones SVG anteriores de los cursos fueron retiradas; el icono de marca se conserva.

La portada incorpora desplazamiento fotográfico lento, etiqueta flotante y un indicador suave. Tarjetas, botones, formularios, diálogos y avisos tienen transiciones. IntersectionObserver activa la entrada progresiva de secciones. El menú marca la página actual. La preferencia de movimiento reducido del sistema se respeta y existe un botón persistente para pausar/reanudar las animaciones. La preferencia local no contiene datos de sesión.

La versión visual se publica como v1.1; el tag v1.0 se conserva como historial de la entrega original.
