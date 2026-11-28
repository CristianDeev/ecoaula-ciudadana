# Trabajo individual y revisión real

Cristian Camilo Arboleda: CristianDeev. Martin Mauricio Ortiz: martinorti.

Se ha generado un proyecto inicial con asistencia de IA desde la cuenta del propietario. No se han creado commits fingiendo la identidad de Martin ni autoaprobaciones presentadas como revisión cruzada. Cada persona debe conocer tanto frontend como backend.

## Próximos aportes sugeridos para los integrantes

- Martin: clonar el repositorio, aceptar la invitación, ejecutar la batería, revisar el flujo de validación de lecciones, proponer y desarrollar una mejora concreta con su cuenta. Una opción es añadir objetivos de aprendizaje del curso tanto en esquema/controlador como en editor y detalle. Es una propuesta, no un trabajo ya realizado.
- Cristian: revisar el PR de Martin y verificar la mejora en la interfaz y API, resolver observaciones y explicar la arquitectura y decisiones actuales.
- Ambos: ensayar una acción denegada y una modificación en vivo. Registrar problemas reales y decisiones reales; no inventar desacuerdos ni reparto retrospectivo.

```sh
git switch main
git pull --ff-only
git switch -c feature/objetivos-de-aprendizaje
# hacer una mejora real y probarla
git add backend frontend docs
git commit -m "feat: mostrar objetivos de aprendizaje del curso"
git push -u origin feature/objetivos-de-aprendizaje
```

Abrir PR, solicitar revisión del otro integrante y atender comentarios. El tag v1.0 representa el estado que se entregue; si deben incorporar cambios antes de entregar, creen una versión nueva siguiendo las reglas del docente y no oculten el historial. Los commits posteriores a la fecha límite no sustituyen el trabajo entregado.
