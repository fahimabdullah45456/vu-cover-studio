/* PDF export — renders layout ops through jsPDF */
window.VUPdf = (function () {

  async function exportPdf(ops, filename, assignmentBody, bodyWeight) {
    if (!window.jspdf) throw new Error("jsPDF failed to load");
    const p = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    p.viewerPreferences({ PrintScaling: "None" });

    /* white page */
    p.setFillColor("#ffffff");
    p.rect(0, 0, 210, 297, "F");



    for (const op of ops) {
      if (op.type === "rect") {
        if (op.fill) p.setFillColor(op.fill);
        if (op.stroke) { p.setDrawColor(op.stroke); p.setLineWidth(op.lw || 0.25); }
        p.rect(op.x, op.y, op.w, op.h, op.fill && op.stroke ? "FD" : op.fill ? "F" : "S");
      } else if (op.type === "line") {
        p.setDrawColor(op.color || "#000");
        p.setLineWidth(op.lw || 0.25);
        p.line(op.x1, op.y1, op.x2, op.y2);
      } else if (op.type === "image") {
        const logo = op.logo === "dept" ? window.DEPT_LOGO : window.VU_LOGO;
        if (logo) p.addImage(logo, op.logo === "dept" ? "JPEG" : "PNG", op.x, op.y, op.w, op.h);
      } else if (op.type === "text") {
        p.setFont("times", op.weight === "bold" ? "bold" : "normal");
        p.setFontSize(op.pt);
        p.setTextColor(op.color || "#000");
        if (op.weight === "semibold") {
          p.setDrawColor(op.color || "#000"); p.setLineWidth(0.08);
        }
        p.text(String(op.text), op.x, op.y, { baseline: "alphabetic", renderingMode: op.weight === "semibold" ? "fillThenStroke" : "fill" });
      }
    }
    if (assignmentBody && assignmentBody.trim()) {
      p.addPage();
      p.setFont("times", bodyWeight === "bold" ? "bold" : "normal"); p.setFontSize(12); p.setTextColor("#181512");
      if (bodyWeight === "semibold") { p.setDrawColor("#181512"); p.setLineWidth(0.08); }
      const lineHeight = 6.1, bottom = 277; let y = 25;
      for (const paragraph of assignmentBody.replace(/\r\n?/g, "\n").split("\n")) {
        const lines = paragraph ? p.splitTextToSize(paragraph, 160) : [""];
        for (const line of lines) {
          if (y > bottom) { p.addPage(); y = 25; }
          if (line) p.text(line, 25, y, { renderingMode: bodyWeight === "semibold" ? "fillThenStroke" : "fill" });
          y += lineHeight;
        }
      }
    }
    p.save(filename);
  }

  function coverFilename(s) {
    const T = VUDATA.DEPTS[s.dept] || VUDATA.DEPTS.CSE;
    const code = (s.courseCode || "Course").replace(/[^a-z0-9_-]/gi, "");
    return code + (s.kind === "assignment" ? "_Assignment_" : "_LabReport_") + (s.reportNo || 1) + (s.sid ? "_" + s.sid : "") + ".pdf";
  }

  function indexFilename(s) {
    return "Index_" + (s.sid || "blank") + ".pdf";
  }

  return { exportPdf, coverFilename, indexFilename };
})();
