// Fixed coordinates keep long names and course titles inside one landscape page.
export function drawCertificate(doc, user, course, enrollment) {
  const green = "#235b45";
  doc.rect(25, 25, 792, 545).lineWidth(2).stroke(green);
  doc.rect(35, 35, 772, 525).lineWidth(0.5).stroke("#c6d6b9");
  doc
    .fillColor(green)
    .font("Helvetica-Bold")
    .fontSize(18)
    .text("ECOAULA", 70, 65, { width: 702, align: "center" });
  doc
    .font("Helvetica")
    .fontSize(10)
    .text("EDUCACIÓN AMBIENTAL Y CIUDADANA", 70, 95, {
      width: 702,
      align: "center",
    });
  doc
    .font("Helvetica-Bold")
    .fontSize(31)
    .text("Certificado de finalización", 65, 140, {
      width: 712,
      align: "center",
    });
  doc
    .fillColor("#57665b")
    .font("Helvetica")
    .fontSize(14)
    .text("Se reconoce a", 70, 210, { width: 702, align: "center" });
  const name = user.name.replace(/\s+/g, " ").trim();
  let nameSize = 28;
  while (nameSize > 14 && doc.fontSize(nameSize).widthOfString(name) > 680)
    nameSize--;
  doc
    .fillColor(green)
    .font("Helvetica-Bold")
    .fontSize(nameSize)
    .text(name, 70, 245, {
      width: 702,
      height: 42,
      align: "center",
      ellipsis: true,
    });
  doc
    .fillColor("#57665b")
    .font("Helvetica")
    .fontSize(13)
    .text("Por completar satisfactoriamente el curso", 70, 305, {
      width: 702,
      align: "center",
    });
  doc
    .fillColor("#19392e")
    .font("Helvetica-Bold")
    .fontSize(20)
    .text(course.title.replace(/\s+/g, " ").trim(), 80, 335, {
      width: 682,
      height: 58,
      align: "center",
      ellipsis: true,
    });
  doc
    .font("Helvetica")
    .fontSize(12)
    .text(
      `Resultado: ${enrollment.score}% | Duración estimada: ${course.duration} minutos`,
      70,
      410,
      { width: 702, align: "center" },
    );
  doc
    .fontSize(11)
    .text(
      `Fecha de finalización: ${new Date(enrollment.completedAt).toLocaleDateString("es-CO", {timeZone:"America/Bogota"})}`,
      70,
      440,
      { width: 702, align: "center" },
    );
  doc
    .fontSize(9)
    .fillColor("#647166")
    .text(`Código: ${enrollment.certificateId}`, 70, 470, {
      width: 702,
      align: "center",
    });
  doc.moveTo(150, 502).lineTo(692, 502).stroke("#c6d6b9");
  doc
    .fontSize(9)
    .text(
      "Constancia de participación educativa. No constituye un título oficial.",
      70,
      520,
      { width: 702, align: "center" },
    );
}
