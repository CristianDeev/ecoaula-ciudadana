import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "./config/database.js";
for (const [role, name, email, password] of [
  [
    "admin",
    "Administración EcoAula",
    "admin@ecoaula.local",
    process.env.SEED_ADMIN_PASSWORD,
  ],
  [
    "student",
    "Estudiante de prueba",
    "estudiante@ecoaula.local",
    process.env.SEED_STUDENT_PASSWORD,
  ],
]) {
  if (!password || password.length < 10)
    throw new Error(
      "Configura SEED_ADMIN_PASSWORD y SEED_STUDENT_PASSWORD (mínimo 10 caracteres).",
    );
  if (!db.prepare("SELECT id FROM users WHERE email=?").get(email))
    db.prepare("INSERT INTO users VALUES(?,?,?,?,?,?)").run(
      randomUUID(),
      name,
      email,
      await bcrypt.hash(password, 12),
      role,
      new Date().toISOString(),
    );
}
const topics = [
  {
    title: "El territorio que habitamos",
    category: "Ambiente",
    duration: 90,
    description:
      "Comprende las relaciones entre agua, biodiversidad y actividades humanas. Aprende a observar tu territorio y a proponer acciones de cuidado con tu comunidad.",
    lessons: [
      [
        "Un territorio vivo",
        "El territorio es una red de relaciones: el agua conecta los ecosistemas, los suelos permiten cultivar y la biodiversidad sostiene procesos como la polinización. Una decisión sobre el uso del suelo puede afectar a personas que viven río abajo. Observa tu barrio: identifica una fuente de agua, una zona verde y una actividad económica. Pregúntate quién usa esos espacios y quién asume los costos de su deterioro. El primer paso de un diagnóstico participativo es escuchar diferentes experiencias, registrar observaciones y separar los hechos de las hipótesis.",
      ],
      [
        "Extractivismo y decisiones informadas",
        "La extracción de recursos puede generar empleo e ingresos, pero también transformar ecosistemas y relaciones sociales. Evaluar un proyecto exige comparar beneficios, impactos acumulativos, alternativas y medidas de seguimiento. Evita asumir que todos los proyectos son equivalentes. Solicita información sobre consumo de agua, residuos, restauración y participación de las comunidades. Contrasta documentos técnicos y testimonios, identifica incertidumbres y registra qué evidencia falta para decidir.",
      ],
      [
        "Del diagnóstico a la acción",
        "Diseña una acción pequeña y verificable. Por ejemplo: mapear puntos de residuos con vecinos, acordar una jornada de separación y medir cuántos puntos mejoran durante cuatro semanas. Define una línea base, una meta realista, responsables y una fecha de evaluación. Prioriza prevenir la generación de residuos antes que reciclarlos. Evita intervenir zonas peligrosas o manipular residuos de riesgo; informa a las entidades competentes. Comparte resultados y ajusta el plan junto a la comunidad.",
      ],
    ],
    questions: [
      [
        "¿Qué permite un diagnóstico participativo?",
        [
          "Integrar observaciones y experiencias diversas",
          "Reemplazar los datos por rumores",
          "Excluir a quienes discrepan",
          "Decidir antes de investigar",
        ],
        0,
        "La participación aporta perspectivas que deben contrastarse con evidencia.",
      ],
      [
        "¿Qué conviene evaluar en un proyecto extractivo?",
        [
          "Solo el empleo inmediato",
          "Impactos, alternativas y beneficios",
          "Solo su publicidad",
          "Únicamente el tamaño del proyecto",
        ],
        1,
        "Una evaluación informada considera consecuencias y alternativas.",
      ],
      [
        "¿Cómo verificar una acción comunitaria?",
        [
          "Con una meta y un indicador",
          "Solo con fotografías bonitas",
          "Con promesas sin fecha",
          "Sin registrar resultados",
        ],
        0,
        "Los indicadores permiten comparar la situación inicial con los resultados.",
      ],
    ],
  },
  {
    title: "Ciudadanía que cuida lo común",
    category: "Ciudadanía",
    duration: 75,
    description:
      "Explora la participación democrática y los derechos ambientales a partir de situaciones cotidianas. Construye una propuesta ciudadana sustentada en evidencia.",
    lessons: [
      [
        "Participar empieza por escuchar",
        "La participación democrática requiere información comprensible, diálogo y posibilidad de incidir. En un conflicto ambiental puede haber intereses legítimos diferentes: salud, empleo, acceso al agua y conservación. Un espacio de deliberación debe permitir expresar esas perspectivas sin agresiones. Identifica quiénes son afectados, qué barreras dificultan participar y qué información necesita cada grupo. No confundas informar una decisión con permitir discutirla.",
      ],
      [
        "Información para decidir",
        "Para comprender una decisión pública, ubica la entidad responsable y los documentos originales. Registra la fecha, el alcance y las preguntas pendientes. Los mecanismos y plazos legales dependen del lugar y del procedimiento: consulta fuentes oficiales vigentes antes de presentar una solicitud. Esta lección ofrece formación ciudadana general, no asesoría jurídica. Puedes organizar tus preguntas por hechos, impactos y acciones esperadas para que una entidad pueda responder de forma concreta.",
      ],
      [
        "Una propuesta ciudadana",
        "Redacta una propuesta con cinco partes: situación observada, evidencia, personas afectadas, acción solicitada y forma de seguimiento. Usa lenguaje respetuoso y diferencia lo observado de lo que aún debe investigarse. Comparte un borrador con otras personas y escucha sus correcciones. La participación también implica hacer seguimiento, rendir cuentas y revisar una propuesta cuando aparece nueva evidencia.",
      ],
    ],
    questions: [
      [
        "¿Qué caracteriza una participación significativa?",
        [
          "Solo recibir publicidad",
          "Informarse, deliberar e incidir",
          "Evitar las diferencias",
          "Hablar sin escuchar",
        ],
        1,
        "Participar implica posibilidades reales de intervenir en las decisiones.",
      ],
      [
        "¿Qué debe incluir una propuesta?",
        [
          "Rumores y acusaciones",
          "Una situación, evidencia y una acción concreta",
          "Solo un eslogan",
          "Datos sin contexto",
        ],
        1,
        "Una propuesta clara conecta evidencia con acciones y seguimiento.",
      ],
    ],
  },
  {
    title: "Detectives de la información ambiental",
    category: "Pensamiento crítico",
    duration: 60,
    description:
      "Aprende a reconocer afirmaciones engañosas, contrastar fuentes y comunicar incertidumbre. Una ruta práctica para compartir información ambiental con responsabilidad.",
    lessons: [
      [
        "Antes de compartir, verifica",
        "Una publicación viral no es necesariamente verdadera. Identifica la afirmación exacta, la fuente original y la fecha. Una fotografía auténtica puede presentarse fuera de contexto. Busca el documento del que sale un dato y comprueba qué población, periodo o lugar describe. Distingue entre una medición y una interpretación. Si no puedes verificar una afirmación, comunica esa limitación y evita presentarla como un hecho.",
      ],
      [
        "Leer cifras sin caer en trampas",
        "Un porcentaje necesita una base de comparación. Un aumento de cien por ciento puede representar pasar de uno a dos casos. Revisa unidades, tamaño de muestra, escala de gráficos y periodo de medición. Una correlación entre dos variables no demuestra por sí sola que una cause la otra. Busca explicaciones alternativas y compara fuentes independientes. La incertidumbre debe comunicarse con claridad, no ocultarse.",
      ],
      [
        "Comunicar con responsabilidad",
        "Construye un mensaje breve que separe hechos comprobados, interpretaciones y preguntas abiertas. Enlaza las fuentes originales y explica sus límites. Si detectas un error en algo que compartiste, corrígelo de forma visible. Evita atacar a las personas: explica por qué una afirmación no está respaldada. La comunicación responsable fortalece el diálogo incluso cuando no existe acuerdo sobre todas las decisiones.",
      ],
    ],
    questions: [
      [
        "¿Qué haces antes de compartir una noticia?",
        [
          "Revisar fuente, fecha y contexto",
          "Contar sus reacciones",
          "Leer solo el título",
          "Confiar en su diseño",
        ],
        0,
        "La trazabilidad de la información permite contrastar una afirmación.",
      ],
      [
        "¿Una correlación demuestra causalidad?",
        [
          "Siempre",
          "Solo si es viral",
          "No, requiere evidencia adicional",
          "Sí, si tiene un gráfico",
        ],
        2,
        "La correlación puede tener explicaciones alternativas.",
      ],
    ],
  },
];
if (!db.prepare("SELECT id FROM courses LIMIT 1").get())
  for (const t of topics) {
    const lessons = t.lessons.map(([title, content]) => ({
      id: randomUUID(),
      title,
      type: "text",
      content,
    }));
    if (t.category === "Ambiente")
      lessons.push(
        {
          id: randomUUID(),
          title: "Cuaderno de campo descargable",
          type: "pdf",
          content:
            "Descarga esta ficha propia de EcoAula para registrar observaciones, escuchar perspectivas y proponer una acción con un indicador de seguimiento. Puedes completarla a mano y conservarla en tu cuaderno.",
          url: "/api/resources/guia-territorio.pdf",
        },
        {
          id: randomUUID(),
          title: "Educación para el desarrollo sostenible",
          type: "video",
          content:
            "Recurso externo de UNESCO: Educación para el Desarrollo Sostenible en acción. Abre el video y reflexiona: ¿qué acción de tu comunidad conecta aprendizaje y sostenibilidad? El material requiere Internet y se mantiene en el canal de su autor.",
          url: "https://www.youtube.com/watch?v=xfRrbhxoqko",
        },
      );
    const questions = t.questions.map(
      ([prompt, options, answer, explanation]) => ({
        id: randomUUID(),
        prompt,
        options,
        answer,
        explanation,
      }),
    );
    db.prepare("INSERT INTO courses VALUES(?,?,?,?,?,?,?,?,?,?)").run(
      randomUUID(),
      t.title,
      t.description,
      t.category,
      "Inicial",
      t.duration,
      1,
      JSON.stringify(lessons),
      JSON.stringify(questions),
      new Date().toISOString(),
    );
  }
console.log(
  "Semilla lista: admin@ecoaula.local y estudiante@ecoaula.local. Contraseñas: las configuradas en backend/.env.",
);
