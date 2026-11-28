import PDFDocument from "pdfkit";

export function territoryGuide(req, res) {
  const doc = new PDFDocument({ size: "A4", margin: 55 });
  res
    .type("pdf")
    .set("Content-Disposition", 'inline; filename="guia-territorio.pdf"');
  doc.pipe(res);
  doc.fillColor("#235b45").fontSize(12).text("ECOAULA / CUADERNO DE CAMPO");
  doc.moveDown().fontSize(28).text("Observar nuestro territorio");
  doc
    .moveDown()
    .fillColor("#3b4d40")
    .fontSize(12)
    .text(
      "Actividad de aprendizaje - 30 minutos. Trabaja en un lugar seguro y respeta la privacidad de las personas. No ingreses a predios sin permiso ni manipules residuos peligrosos.",
    );
  const sections = [
    [
      "1. Mira y describe",
      "Fecha y lugar general: __________________________________________\n¿Qué fuente de agua, zona verde o espacio común observas?\n____________________________________________________________\n¿Qué actividades ocurren alrededor?\n____________________________________________________________",
    ],
    [
      "2. Escucha y contrasta",
      "¿Quiénes usan este espacio? ¿Qué perspectivas faltan?\n____________________________________________________________\n¿Qué observaste directamente y qué necesitas comprobar?\n____________________________________________________________",
    ],
    [
      "3. Propón una acción",
      "Una acción posible con la comunidad:\n____________________________________________________________\nResponsable y fecha de seguimiento:\n____________________________________________________________\nIndicador para comparar antes y después:\n____________________________________________________________",
    ],
  ];
  for (const [title, body] of sections) {
    doc.moveDown(1.4).fillColor("#235b45").fontSize(16).text(title);
    doc
      .moveDown(0.6)
      .fillColor("#3b4d40")
      .fontSize(11)
      .text(body, { lineGap: 6 });
  }
  doc
    .moveDown(2)
    .fontSize(9)
    .fillColor("#647166")
    .text(
      "Material propio de EcoAula. Formación introductoria; no constituye asesoría jurídica ni evaluación ambiental profesional.",
    );
  doc.end();
}
