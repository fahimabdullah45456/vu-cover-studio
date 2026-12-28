/* VU cover page layout engine.
   One geometry (A4, mm) drives the live preview, the template
   thumbnails and the exported PDF — same as the original app. */
window.VULayout = (function () {
  const PX_PER_MM = 96 / 25.4;
  let ctx = null;

  function getCtx() {
    if (!ctx) ctx = document.createElement("canvas").getContext("2d");
    return ctx;
  }

  /* width of a Times New Roman string in mm */
  function measure(text, pt, bold) {
    if (!text) return 0;
    const c = getCtx();
    c.font = `${bold ? 700 : 400} ${pt * 96 / 72}px "Times New Roman", Times, serif`;
    return (c.measureText(text).width / PX_PER_MM);
  }

  /* word-wrap into lines no wider than w mm */
  function wrap(text, pt, bold, w) {
    const L = [""];
    text.split(" ").forEach(word => {
      const attempt = L[L.length - 1] ? L[L.length - 1] + " " + word : word;
      if (measure(attempt, pt, bold) <= w) { L[L.length - 1] = attempt; return; }
      if (L[L.length - 1]) L.push("");
      for (const ch of word) {
        if (L[L.length - 1] && measure(L[L.length - 1] + ch, pt, bold) > w) L.push("");
        L[L.length - 1] += ch;
      }
    });
    return L;
  }

  /* biggest size <= pt at which text fits in max lines of width w */
  function fit(text, pt, bold, w, max) {
    let L = wrap(text, pt, bold, w);
    while (pt > 4 && L.length > max) { pt -= 0.5; L = wrap(text, pt, bold, w); }
    return { L, pt, h: L.length * pt * 0.38 };
  }

  const INK = "#181512", TERRA = "#C04020", MUTE = "#4d463f", WHITE = "#ffffff";

  /* ---------- shared drawing helpers (push ops) ---------- */
  function makeHelpers(ops, weights) {
    let section = "header";
    const setSection = name => { section = name; };
    const t = (text, x, y, o) => {
      o = o || {};
      if (!text) return;
      ops.push({
        type: "text", text: String(text), x, y,
        pt: o.pt || 11, bold: !!o.bold,
        weight: (weights && weights[section] && weights[section] !== "original") ? weights[section] : (o.bold ? "bold" : "regular"), align: o.align || "l",
        color: o.color || INK
      });
    };
    const ctr = (text, y, o) => {                     /* centered text */
      o = o || {};
      let pt = o.pt || 11;
      const w = measure(text, pt, o.bold);
      if (w > (o.max || 170)) pt = pt * (o.max || 170) / w;
      t(text, 105 - measure(text, pt, o.bold) / 2, y, {
        pt, bold: o.bold, align: "c", color: o.color
      });
    };
    const rule = (x1, y, x2, color, lw) =>
      ops.push({ type: "line", x1, y1: y, x2, y2: y, color: color || INK, lw: lw || 0.3 });
    const vline = (x, y1, y2, color, lw) =>
      ops.push({ type: "line", x1: x, y1, x2: x, y2, color: color || INK, lw: lw || 0.3 });
    const rect = (x, y, w, h, o) => ops.push({
      type: "rect", x, y, w, h,
      stroke: (o && o.stroke) || null,
      fill: (o && o.fill) || null,
      lw: (o && o.lw) || 0.25
    });
    const logo = (x, y, w, h, kind = "university") => ops.push({ type: "image", x, y, w, h, logo: kind });
    /* dotted leader between two x positions */
    const dots = (x1, x2, y, color) => {
      for (let x = x1; x < x2; x += 2)
        ops.push({ type: "rect", x, y: y - 0.2, w: 0.45, h: 0.45, fill: color || INK, lw: 0 });
    };
    /* aligned "label : value" pair used by the student block */
    const pair = (label, value, y, opts) => {
      opts = opts || {};
      const lx = opts.lx || 34, vx = opts.vx || 62, rx = opts.rx || 186;
      t(label, lx, y, { pt: opts.pt || 11, bold: true, color: opts.labelColor });
      const dash = opts.dotted ? null : t;
      t(":", lx + (opts.gap != null ? opts.gap : measure(label, opts.pt || 11, true)), y, { pt: opts.pt || 11, bold: true, color: opts.labelColor });
      if (value) {
        if (opts.dotted) dots(lx + measure(label, opts.pt || 11, true) + 4, vx - 2, y, opts.labelColor);
        const f = fit(String(value), opts.pt || 11, false, rx - vx);
        f.L.forEach((l, i) => t(l, vx, y + i * f.pt * 0.42, { pt: f.pt }));
      } else if (opts.underline) {
        /* blank writing line */
        rule(vx, y + 1.6, rx, opts.lineColor || "#9b948a", 0.2);
      }
    };
    /* text centred on cx (used by table cells) */
    const mid = (text, cx, y, o) => t(text, cx - measure(text, o.pt, o.bold) / 2, y, o);
    return { t, ctr, mid, rule, vline, rect, logo, dots, pair, setSection };
  }

  /* date input -> 28-12-2026 */
  function fmtDate(iso) {
    if (!iso) return "";
    return String(iso).split("-").reverse().join("-");
  }

  /* Classic recreates the supplied DOCX: two header lines, course fields,
     experiment table and the two-column submitted-by/to table. */
  function buildClassic(s, T) {
    const ops = [], H = makeHelpers(ops, s.weights);
    const variant = s.template | 0;
    const accent = variant === 10 ? "#1f405a" : variant === 11 ? "#283546" : "#844c36";
    const tint = variant === 10 ? "#edf3f6" : variant === 11 ? "#f0f2f4" : "#f7f0e9";
    if (variant === 12) {
      H.rect(9, 10, 192, 277, { stroke: "#9b755d", lw: 0.45 });
      H.rect(11, 12, 188, 273, { stroke: "#d8c6b7", lw: 0.22 });
    }
    if (s.border) H.rect(8, 8, 194, 281, { stroke: TERRA, lw: 0.5 });
    if (s.dept === "CSE") H.logo(22, 17, 23, 23, "dept");
    H.logo(168, 16, 22, 31, "university");
    H.ctr(T.name, 30.5, { pt: 16, max: 117 });
    H.ctr("Varendra University", 37.5, { pt: 16, max: 120 });
    if (variant === 10) { H.rule(25.4, 51, 196.5, accent, 0.5); }
    if (variant === 11) H.rect(25.4, 51, 171.1, 14, { fill: accent });
    if (variant === 12) { H.rule(62, 48.5, 148, accent, 0.35); H.rule(75, 50, 135, accent, 0.2); }
    H.setSection("document");
    H.ctr(s.kind === "assignment" ? "Assignment" : "Lab Report", 60.5, { pt: 22, color: variant === 11 ? WHITE : variant >= 10 ? accent : INK });
    function single(text, x, y, width, pt) {
      const f = fit(String(text || ""), pt, false, width, 1);
      H.t(f.L.join(" "), x, y, { pt: f.pt });
    }
    H.setSection("course");
    single("Course Code : " + (s.courseCode || ""), 25.4, 82.5, 168, 14);
    single("Course Title  : " + (s.courseName || ""), 25.4, 91.5, 168, 14);
    const left=25.4, right=196.5, y1=114, y2=131, y3=146;
    if (variant >= 10) {
      H.rect(left,y1,31.6,y3-y1,{fill:tint});
      H.rect(57,y1,5,y3-y1,{fill:tint});
    }
    H.rect(left,y1,right-left,y3-y1,{stroke:variant >= 10 ? accent : INK,lw:variant === 11 ? 0.35 : 0.2});
    H.vline(57,y1,y3,INK,0.2); H.vline(62,y1,y3,INK,0.2); H.rule(left,y2,right,INK,0.2);
    H.setSection("document");
    H.t(s.kind === "assignment" ? "Assignment" : "Experiment",27.5,118,{pt:11.5}); H.t("No.",27.5,123,{pt:11.5});
    H.t(s.kind === "assignment" ? "Assignment" : "Experiment",27.5,135,{pt:11.5}); H.t("Name",27.5,140,{pt:11.5});
    H.t(":",59,118,{pt:12}); H.t(":",59,135,{pt:12});
    single(String(s.reportNo || ""),64,118.5,128,14);
    const title = fit((s.expName || "").trim(), 11.5, false, 127, 2);
    title.L.forEach((line,i)=>H.t(line,64,135+i*5,{pt:title.pt}));
    const top=164, bottom=227, split=107.5;
    if (variant >= 10) H.rect(left,top,right-left,8.5,{fill:tint});
    H.rect(left,top,right-left,bottom-top,{stroke:variant >= 10 ? accent : INK,lw:variant === 11 ? 0.35 : 0.2}); H.vline(split,top,bottom,INK,0.2);
    if (variant >= 10) H.rule(left,top+8.5,right,accent,0.25);
    H.setSection("student"); H.t("Submitted by",28.5,169,{pt:15,color:variant >= 10 ? accent : INK}); H.setSection("teachers"); H.t("Submitted to",109.5,169,{pt:15,color:variant >= 10 ? accent : INK});
    const fields = [["Name",s.name],["ID",s.sid],["Section",s.section],["Semester",s.semester],["Batch",s.batch]];
    H.setSection("student");
    fields.forEach(([k,v],i)=>single(k+" : "+(v || ""),28.5,177+i*9,76,13.5));
    H.setSection("teachers");
    (s.teachers || []).filter(teacher => teacher.name || teacher.desig).slice(0,2).forEach((teacher,i)=>{
      const y=177+i*18;
      single((i+1)+". "+(teacher.name || ""),109.5,y,83,13.5);
      single(teacher.desig || "",109.5,y+9,83,13.5);
    });
    let optionalY = 237;
    H.setSection("group");
    if ((s.members || []).some(m=>m.name)) {
      single("Group members: " + s.members.filter(m=>m.name).map(m=>m.name+(m.id ? " ("+m.id+")" : "")).join(", "),25.4,optionalY,170,10);
      optionalY += 6;
    }
    H.setSection("course");
    if ((s.kind !== "assignment" && s.perf) || s.sub) {
      single([s.kind !== "assignment" && s.perf ? "Date of performance: " + fmtDate(s.perf) : "",s.sub ? "Submission date: " + fmtDate(s.sub) : ""].filter(Boolean).join("     "),25.4,optionalY,170,10);
    }
    return ops;
  }

  /* Three contemporary covers: same content and shared PDF/preview operations. */
  function buildModern(s, T, variant) {
    const ops = [], H = makeHelpers(ops, s.weights);
    const assignment = s.kind === "assignment";
    const type = assignment ? "Assignment" : "Lab Report";
    const accent = variant === 13 ? "#9b3c2b" : variant === 14 ? "#25465e" : "#965b3e";
    const ink = "#242321", muted = "#615c56", line = variant === 14 ? "#b5c7d0" : "#d7cfc5";
    const tint = variant === 13 ? "#f8f3ef" : variant === 14 ? "#eef3f5" : "#f7f1e9";
    if (s.border) H.rect(8, 8, 194, 281, { stroke: accent, lw: 0.35 });
    function one(text, x, y, w, pt, bold, color) {
      const v = String(text || "").replace(/\s+/g, " ").trim();
      if (!v) return;
      const f = fit(v, pt, !!bold, w, 1);
      H.t(f.L.join(" "), x, y, { pt: f.pt, bold: !!bold, color: color || ink });
    }
    function lines(text, x, y, w, pt, max, bold, color) {
      const f = fit(String(text || "").trim().replace(/\s+/g, " "), pt, !!bold, w, max);
      f.L.forEach((l, i) => H.t(l, x, y + i * f.pt * 0.42, { pt: f.pt, bold: !!bold, color: color || ink }));
    }
    function field(label, value, x, y, width) {
      H.t(label, x, y, { pt: 9.5, color: muted });
      one(value || "-", x + 25, y, width - 25, 10.5, false, ink);
    }
    // Header
    H.setSection("header");
    if (variant === 13) {
      H.rect(20, 15, 28, 1.2, { fill: accent });
      H.t("VARENDRA UNIVERSITY", 20, 26, { pt: 14, bold: true, color: ink });
      one(T.name, 20, 32, 125, 9.5, false, muted);
      H.logo(171, 13, 17, 25, "university");
      if (s.dept === "CSE") H.logo(146, 16, 18, 18, "dept");
      H.rule(20, 43, 190, line, 0.25);
    } else if (variant === 14) {
      H.rect(0, 0, 210, 5, { fill: accent });
      H.logo(20, 14, 16, 23, "university");
      H.t("VARENDRA UNIVERSITY", 43, 23, { pt: 14, bold: true, color: ink });
      one(T.name, 43, 30, 120, 10, false, muted);
      if (s.dept === "CSE") H.logo(172, 16, 18, 18, "dept");
      H.rule(20, 42, 190, line, 0.25);
    } else {
      H.rect(16, 16, 2, 24, { fill: accent });
      if (s.dept === "CSE") H.logo(24, 16, 18, 18, "dept");
      H.logo(169, 13, 17, 24, "university");
      H.ctr("Varendra University", 24, { pt: 15, bold: true, max: 118, color: ink });
      H.ctr(T.name, 31, { pt: 9.5, max: 120, color: muted });
      H.rule(20, 43, 190, line, 0.25);
    }
    // Document identity and title. Reserve a fixed area for up to three title lines.
    H.setSection("document");
    if (variant === 13) {
      H.t("ACADEMIC SUBMISSION", 20, 54, { pt: 9, bold: true, color: accent });
      H.t(type, 20, 69, { pt: 25, bold: true, color: ink });
      one("NO. " + (s.reportNo || 1), 160, 67, 30, 11, true, accent);
      H.t(assignment ? "ASSIGNMENT TITLE" : "EXPERIMENT TITLE", 20, 83, { pt: 9, bold: true, color: muted });
      lines(s.expName || "", 20, 93, 170, 15, 3, false, ink);
    } else if (variant === 14) {
      H.rect(20, 50, 170, 28, { fill: tint });
      H.rect(20, 50, 1.5, 28, { fill: accent });
      H.t(type, 27, 62, { pt: 22, bold: true, color: ink });
      one((assignment ? "ASSIGNMENT" : "REPORT") + "  /  " + (s.reportNo || 1), 27, 71, 150, 9.5, true, accent);
      H.t(assignment ? "ASSIGNMENT TITLE" : "EXPERIMENT TITLE", 20, 88, { pt: 9, bold: true, color: muted });
      lines(s.expName || "", 20, 97, 170, 14, 3, false, ink);
    } else {
      H.t("STUDENT SUBMISSION", 20, 54, { pt: 9, bold: true, color: accent });
      H.rule(20, 58, 190, accent, 0.45);
      H.ctr(type, 69, { pt: 23, bold: true, color: ink });
      H.ctr("NO. " + (s.reportNo || 1), 77, { pt: 9.5, bold: true, color: accent });
      H.rule(20, 82, 190, line, 0.25);
      H.t(assignment ? "ASSIGNMENT TITLE" : "EXPERIMENT TITLE", 20, 91, { pt: 9, bold: true, color: muted });
      lines(s.expName || "", 20, 100, 170, 13, 2, false, ink);
    }
    // Course band; all labels and values respect the course section weight.
    H.setSection("course");
    if (variant === 14) H.rect(20, 118, 170, 28, { stroke: line, lw: 0.25 });
    else if (variant === 15) H.rect(20, 118, 170, 28, { fill: tint });
    else { H.rule(20, 118, 190, line, 0.25); H.rule(20, 146, 190, line, 0.25); }
    const cx = variant === 13 ? 20 : 25;
    H.t("COURSE CODE", cx, 126, { pt: 8.5, bold: true, color: muted });
    one(s.courseCode || "-", cx, 136, 43, 12, true, ink);
    H.t("COURSE TITLE", cx + 52, 126, { pt: 8.5, bold: true, color: muted });
    lines(s.courseName || "-", cx + 52, 134, 107, 11.5, 2, false, ink);
    // Student and teacher columns.
    if (variant === 15) H.vline(104, 158, 215, line, 0.25);
    H.setSection("student");
    H.t("SUBMITTED BY", 20, 159, { pt: 10, bold: true, color: accent });
    H.rule(20, 163, 96, line, 0.25);
    [["Name",s.name],["Student ID",s.sid],["Section",s.section],["Semester",s.semester],["Batch",s.batch],["Session",s.session]]
      .forEach(([k,v],i)=>field(k,v,20,171+i*7,76));
    H.setSection("teachers");
    H.t("SUBMITTED TO", 112, 159, { pt: 10, bold: true, color: accent });
    H.rule(112, 163, 190, line, 0.25);
    const teachers = (s.teachers || []).slice(0,2).filter(x => x.name || x.desig);
    if (!teachers.length) H.t("-", 112, 172, { pt: 11, color: muted });
    teachers.forEach((tc,i)=>{
      const y = 172 + i*19;
      one(tc.name || "-", 112, y, 78, 11, true, ink);
      one(tc.desig || "", 112, y+6, 78, 10, false, muted);
    });
    // Optional group details and dates, with bounded wrapping to protect the footer.
    H.setSection("group");
    const members = (s.members || []).filter(m=>m.name || m.id).slice(0,4);
    if (members.length) {
      H.t("GROUP MEMBERS", 20, 228, { pt: 9, bold: true, color: accent });
      H.rule(20, 232, 190, line, 0.25);
      members.forEach((m,i)=>one((m.name || "") + (m.id ? "  /  " + m.id : "") + (m.desig ? "  /  " + m.desig : ""), 20+(i%2)*88, 240+Math.floor(i/2)*7, 80, 10, false, ink));
    }
    H.setSection("course");
    H.rule(20, 262, 190, line, 0.25);
    if (!assignment && s.perf) one("PERFORMED  " + fmtDate(s.perf), 20, 270, 78, 9.5, false, muted);
    if (s.sub) one("SUBMITTED  " + fmtDate(s.sub), 112, 270, 78, 9.5, false, muted);
    H.setSection("header");
    H.t("VARENDRA UNIVERSITY", 20, 283, { pt: 8, bold: true, color: muted });
    one("ACADEMIC SUBMISSION", 143, 283, 47, 8, false, muted);
    return ops;
  }

  /* =========================================================
     COVER PAGE  — follows the VU "DBMS Lab Cover.docx" format
     ========================================================= */
  function buildCover(s) {
    const ops = [];
    const H = makeHelpers(ops, s.weights);
    const tpl = s.template | 0;
    const T = VUDATA.DEPTS[s.dept] || VUDATA.DEPTS.CSE;
    const course = [s.courseCode || "", s.courseName || ""];
    if (tpl >= 13 && tpl <= 15) return buildModern(s, T, tpl);
    if (tpl === 0 || (tpl >= 10 && tpl <= 12)) return buildClassic(s, T);
    const isBanner = tpl === 1;
    const isElegant = tpl === 6;

    /* ---- border ---- */
    if (s.border) {
      H.rect(8, 8, 194, 281, { stroke: TERRA, lw: 1.2 });
      H.rect(10.8, 10.8, 188.4, 275.4, { stroke: "#d8b7a8", lw: 0.35 });
    }

    /* Shared corner logos across all designs. The supplied department logo is CSE-specific. */
    if (s.dept === "CSE") H.logo(20, 14, 23, 23, "dept");
    H.logo(168, 12, 19, 27, "university");
    H.ctr("Varendra University", 28, { pt: 19, bold: true, max: 120 });
    H.ctr(T.name, 36, { pt: 10.5, max: 120, color: MUTE });
    if (tpl === 8) { H.rect(13, 9, 184, 279, { stroke: TERRA, lw: 0.5 }); H.rule(48, 45, 162, TERRA, 0.6); }
    else if (tpl === 9) H.rule(74, 45, 136, INK, 0.25);
    else H.rule(40, 48, 170, isElegant ? TERRA : "#b9b2a6", isElegant ? 0.6 : 0.25);

    H.setSection("document");
    /* ---- lab report no + title ---- */
    const topY = 58;
    if (isBanner) H.rect(14, 50, 182, 12, { fill: "#22201b" });
    H.ctr((s.kind === "assignment" ? "Assignment No - " : "Lab Report No - ") + (s.reportNo || 1), topY, { pt: 13.5, bold: true, color: isBanner ? WHITE : INK });
    let title = (s.expName || "").trim().replace(/\s+/g, " ");
    if (title) {
      const f = fit(title, 13.5, true, 158, 2);
      f.L.forEach((l, i) =>
        H.ctr(l, topY + 9 + i * (f.pt * 0.45), { pt: f.pt, bold: true, color: tpl === 6 ? TERRA : INK }));
    }

    H.setSection("student");
    /* ---- student block ---- */
    const sY = topY + (title ? 26 : 12);
    const rows = [
      ["Name", s.name],
      ["Student ID", s.sid],
      ["Section", s.section],
      ["Semester", s.semester ? s.semester + " Semester" : ""],
      ["Batch", s.batch]
    ].filter(r => r[0]);

    if (tpl === 7) {
      /* compact: two-column grid */
      let y = sY;
      for (let i = 0; i < rows.length; i += 2) {
        H.pair(rows[i][0], rows[i][1], y, { lx: 34, vx: 60, pt: 10 });
        if (rows[i + 1]) H.pair(rows[i + 1][0], rows[i + 1][1], y, { lx: 108, vx: 134, pt: 10 });
        y += 7.5;
      }
    } else if (tpl === 2 || tpl === 9) {
      /* centered lines */
      let y = sY;
      rows.forEach(([k, v]) => {
        const txt = k + " : " + (v || "");
        H.ctr(txt, y, { pt: 11.5 });
        y += 7.5;
      });
    } else if (tpl === 5) {
      /* table */
      let y = sY;
      const xw = [34, 44, 108];
      rows.forEach(([k, v]) => {
        H.rect(xw[0], y - 5, xw[1], 7.2, { stroke: INK, lw: 0.25 });
        H.rect(xw[0] + xw[1], y - 5, 176 - 34 - 44, 7.2, { stroke: INK, lw: 0.25 });
        H.t(k, xw[0] + 2, y, { pt: 10.5, bold: true });
        if (v) H.t(v, xw[0] + xw[1] + 2, y, { pt: 10.5 });
        y += 7.2;
      });
    } else {
      /* classic / banner / ruled / dotted / elegant */
      let y = sY;
      rows.forEach(([k, v]) => {
        const dotted = tpl === 4;
        const ruled = tpl === 3;
        H.pair(k, v, y, {
          lx: 40, vx: 68, rx: 186, pt: 11,
          dotted, labelColor: tpl === 6 ? TERRA : INK
        });
        if (ruled) H.rule(40, y + 2, 186, "#c6bfb3", 0.15);
        y += 8;
      });
    }

    /* ---- submitted by / submitted to ---- */
    const byY = sY + rows.length * 8 + 10;
    const leftX = 34, rightX = 112, colW = 72;

    /* heading */
    if (isElegant) {
      H.t("Submitted By", leftX, byY, { pt: 12, bold: true, color: TERRA });
      H.rule(leftX, byY + 2, leftX + colW, TERRA, 0.3);
      H.setSection("teachers"); H.t("Submitted To", rightX, byY, { pt: 12, bold: true, color: TERRA });
      H.rule(rightX, byY + 2, rightX + colW, TERRA, 0.3);
    } else {
      H.t("Submitted By", leftX, byY, { pt: 12, bold: true });
      H.setSection("teachers"); H.t("Submitted To", rightX, byY, { pt: 12, bold: true });
    }
    H.vline(106, byY - 2, byY + 30, "#c6bfb3", 0.2);

    /* left: submitter (student + optional group) */
    H.setSection("student");
    const people = [{ n: s.name, r: s.sid }];
    (s.members || []).forEach(m => { if (m.name) people.push({ n: m.name, r: m.id, d: m.desig }); });
    let y = byY + 8;
    people.slice(0, 5).forEach((p, i) => {
      H.setSection(i === 0 ? "student" : "group");
      const pre = (i + 1) + ". ";
      const name = pre + (p.n || "");
      const f = fit(name, 10, false, colW - 2);
      f.L.forEach((l, j) => H.t(l, leftX, y + j * 4.4, { pt: f.pt }));
      if (p.r) H.t("ID: " + p.r, leftX + 26, y + (f.L.length - 1) * 4.4 + 4.6, { pt: 8.5, color: MUTE });
      if (p.d) H.t(p.d, leftX + 26, y + (f.L.length - 1) * 4.4 + 8.6, { pt: 8.5, color: MUTE });
      y += f.L.length * 4.4 + (p.r || p.d ? 5 : 1.6);
    });

    /* right: teachers */
    H.setSection("teachers");
    y = byY + 8;
    (s.teachers || []).forEach((tc, i) => {
      if (!tc.name && !tc.desig) return;
      const pre = (i + 1) + ". Name: " + (tc.name || "");
      const f = fit(pre, 10, false, colW - 2);
      f.L.forEach((l, j) => H.t(l, rightX, y + j * 4.4, { pt: f.pt }));
      y += f.L.length * 4.4;
      if (tc.desig) {
        const d = fit("Designation: " + tc.desig, 10, false, colW - 2);
        d.L.forEach((l, j) => H.t(l, rightX, y + j * 4.4, { pt: f.pt, color: MUTE }));
        y += d.L.length * 4.4;
      }
      y += 2.5;
    });

    H.setSection("course");
    /* ---- course block ---- */
    const cY = Math.max(byY + 34, 218);
    if (tpl === 5) {
      H.rect(34, cY - 5.5, 142, 7.2, { stroke: INK, lw: 0.25 });
      H.t("Course Code", 36, cY, { pt: 10.5, bold: true });
      H.t(course[0], 72, cY, { pt: 10.5 });
      H.rect(34, cY + 1.7, 142, 7.2, { stroke: INK, lw: 0.25 });
      H.t("Course Title", 36, cY + 7.2, { pt: 10.5, bold: true });
      H.t(course[1], 72, cY + 7.2, { pt: 10.5 });
      H.rect(34, cY + 8.9, 142, 7.2, { stroke: INK, lw: 0.25 });
      H.t("Submission Date", 36, cY + 14.4, { pt: 10.5, bold: true });
      H.t(fmtDate(s.sub), 72, cY + 14.4, { pt: 10.5 });
      if (s.kind !== "assignment" && s.perf) {
        H.rect(34, cY + 16.1, 142, 7.2, { stroke: INK, lw: 0.25 });
        H.t("Date of Performance", 36, cY + 21.6, { pt: 10.5, bold: true });
        H.t(fmtDate(s.perf), 72, cY + 21.6, { pt: 10.5 });
      }
    } else {
      const crows = [
        ["Course Code", course[0]],
        ["Course Title", course[1]],
        ["Submission Date", fmtDate(s.sub)]
      ];
      let cy = cY;
      crows.forEach(([k, v]) => {
        H.pair(k, v, cy, {
          lx: 40, vx: 82, rx: 186, pt: 11,
          dotted: tpl === 4, labelColor: tpl === 6 ? TERRA : INK
        });
        if (tpl === 3) H.rule(40, cy + 2, 186, "#c6bfb3", 0.15);
        cy += 8;
      });
      /* dates of performance for lab reports */
      if (s.kind !== "assignment" && s.perf) {
        H.pair("Date of Performance", fmtDate(s.perf), cy, {
          lx: 40, vx: 82, rx: 186, pt: 11,
          dotted: tpl === 4, labelColor: tpl === 6 ? TERRA : INK
        });
        if (tpl === 3) H.rule(40, cy + 2, 186, "#c6bfb3", 0.15);
      }
    }

    H.setSection("teachers");
    /* ---- signature lines ---- */
    const sigY = 272;
    const sigs = (s.teachers || []).filter(t => t.name).slice(0, 2);
    H.rule(40, sigY, 95, "#6d675f", 0.25);
    H.rule(115, sigY, 170, "#6d675f", 0.25);
    H.t("Signature of Teacher", 46, sigY + 5, { pt: 9.5, color: MUTE });
    H.t("Signature of Teacher", 121, sigY + 5, { pt: 9.5, color: MUTE });
    if (sigs[0]) H.t(sigs[0].name, 40, sigY - 2.5, { pt: 8.5, color: MUTE });
    if (sigs[1]) H.t(sigs[1].name, 115, sigY - 2.5, { pt: 8.5, color: MUTE });

    return ops;
  }

  /* =========================================================
     INDEX PAGE — table of experiments
     ========================================================= */
  function buildIndex(s) {
    const ops = [];
    const H = makeHelpers(ops, s.weights);
    const T = VUDATA.DEPTS[s.dept] || VUDATA.DEPTS.CSE;
    const course = [s.courseCode || "", s.courseName || ""];

    /* Header and student/course details */
    if (s.dept === "CSE") H.logo(20, 10, 20, 20, "dept");
    H.logo(170, 8, 16, 23, "university");
    H.ctr(T.name, 18, { pt: 11, max: 126 });
    H.ctr("Varendra University", 25, { pt: 14, bold: true, max: 125 });
    H.setSection("document");
    H.ctr("INDEX", 38, { pt: 16, bold: true });
    function line(label, value, x, y, w) {
      const text = label + ": " + (value || "");
      const f = fit(text, 10, false, w, 1);
      H.t(f.L.join(" "), x, y, {pt: f.pt});
    }
    H.setSection("student");
    line("Name", s.name, 18, 47, 100);
    line("Student ID", s.sid, 120, 47, 72);
    line("Section", s.section, 18, 54, 55);
    line("Semester", s.semester, 120, 54, 72);
    H.setSection("course");
    line("Course code", course[0], 18, 62, 78);
    line("Course name", course[1], 18, 69, 174);

    H.setSection("document");
    /* table */
    const cols = [
      { w: 16, head: ["Topic", "No."] },
      { w: 62, head: ["Topic Name"] },
      { w: 27, head: ["Date of", "Performance"] },
      { w: 27, head: ["Date of", "Submission"] },
      { w: 22, head: ["Signature"] },
      { w: 20, head: ["Remark"] }
    ];
    const x0 = 18, top = 76, hh = 14;
    const rows = (s.rows || []).length || 1;
    const h = Math.min(24, (282 - top - hh) / rows);
    const total = x0 + cols.reduce((a, c) => a + c.w, 0);

    /* header row */
    let x = x0;
    cols.forEach(c => {
      H.rect(x, top, c.w, hh, { stroke: INK, lw: 0.3 });
      const lines = c.head;
      const y0 = top + (hh - lines.length * 4.4) / 2 + 3.6;
      lines.forEach((l, i) => H.mid(l, x + c.w / 2, y0 + i * 4.4, { pt: 9, bold: true }));
      x += c.w;
    });

    /* body rows */
    (s.rows || []).forEach((row, i) => {
      const y = top + hh + i * h;
      let x = x0;
      H.rule(x0, y, total, "#8d8780", 0.2);
      cols.forEach((c, j) => {
        H.rect(x, y, c.w, h, { stroke: "#8d8780", lw: 0.15 });
        let v = (row[j] || "").trim();
        if (j === 2 || j === 3) v = v ? fmtDate(v) : "";
        if (v) {
          const f = fit(v, 9, false, c.w - 3, Math.max(1, Math.floor((h - 2) / 4)));
          const y0 = y + (h - f.L.length * f.pt * 0.4) / 2 + f.pt * 0.3;
          f.L.forEach((l, k) => H.mid(l, x + c.w / 2, y0 + k * f.pt * 0.4, { pt: f.pt }));
        }
        x += c.w;
      });
    });

    return ops;
  }

  /* =========================================================
     SVG renderer (preview + thumbnails)
     ========================================================= */
  function esc(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function toSVG(ops, opts) {
    opts = opts || {};
    const parts = [
      `<svg viewBox="0 0 210 297" ${opts.thumb ? 'aria-hidden="true"' : 'role="img" aria-label="Cover preview"'}>`,
      `<rect width="210" height="297" fill="#ffffff"/>`
    ];
    ops.forEach(op => {
      if (op.type === "rect") {
        parts.push(`<rect x="${+op.x.toFixed(2)}" y="${+op.y.toFixed(2)}" width="${+op.w.toFixed(2)}" height="${+op.h.toFixed(2)}" ` +
          `fill="${op.fill || "none"}" stroke="${op.stroke || "none"}" stroke-width="${op.lw}"/>`);
      } else if (op.type === "line") {
        parts.push(`<line x1="${+op.x1.toFixed(2)}" y1="${+op.y1.toFixed(2)}" x2="${+op.x2.toFixed(2)}" y2="${+op.y2.toFixed(2)}" ` +
          `stroke="${op.color}" stroke-width="${op.lw}"/>`);
      } else if (op.type === "image") {
        parts.push(`<image href="${op.logo === "dept" ? "assets/dept-logo.jpg" : "assets/logo.png"}" x="${op.x}" y="${op.y}" width="${op.w}" height="${op.h}" preserveAspectRatio="xMidYMid meet"/>`);
      } else if (op.type === "text") {
        const sz = (op.pt * 0.3528).toFixed(2);
        const anchor = op.align === "c" ? "middle" : op.align === "r" ? "end" : "start";
        const w = measure(op.text, op.pt, op.bold).toFixed(2);
        parts.push(`<text x="${+op.x.toFixed(2)}" y="${+op.y.toFixed(2)}" font-family="Times New Roman,Times,serif" ` +
          `font-size="${sz}" font-weight="${op.weight === "bold" ? 700 : op.weight === "semibold" ? 600 : 400}" fill="${op.color}" textLength="${w}" ` +
          `lengthAdjust="spacingAndGlyphs" style="white-space:pre">${esc(op.text)}</text>`);
      }
    });
    parts.push("</svg>");
    return parts.join("");
  }

  return { buildCover, buildIndex, toSVG, measure, fit, wrap, fmtDate };
})();
