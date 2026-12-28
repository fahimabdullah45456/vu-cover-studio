/* VU Cover Studio — dashboard application logic */
(function () {
  const $ = sel => document.querySelector(sel);
  const $$ = sel => [...document.querySelectorAll(sel)];
  const VU = window.VUDATA, L = window.VULayout, S = window.VUStore, PDF = window.VUPdf;

  /* ---------------- state ---------------- */
  const today = new Date();
  const todayISO = new Date(today - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  const DEFAULT = {
    doc: "cover",            /* cover | index */
    dept: "CSE",
    courseIdx: 35,           /* preset is optional */
    courseCode: "CSE 3104", courseName: "Database Management System Lab",
    reportNo: 1,
    expName: "",
    perf: "",
    sub: "",
    name: "", sid: "", section: "", semester: "5th", batch: "",
    kind: "lab", assignmentBody: "", weights: {},
    members: [],             /* extra group members, max 4 */
    teachers: [{ name: "", desig: "" }, { name: "", desig: "" }],
    template: 0,
    border: false,
    rows: [["", "", "", "", "", ""]]
  };

  const freshState = () => JSON.parse(JSON.stringify(DEFAULT));
  function restoreState(saved) {
    const result = Object.assign(freshState(), saved || {});
    if (saved && (saved.courseCode == null || saved.courseName == null)) {
      const dept = VU.DEPTS[result.dept] || VU.DEPTS.CSE;
      const oldCourses = result.dept === "CSE" ? VU.LEGACY_CSE : dept.courses;
      const course = oldCourses[result.courseIdx] || oldCourses[0];
      result.courseCode = course[0]; result.courseName = course[1];
    }
    const courses = (VU.DEPTS[result.dept] || VU.DEPTS.CSE).courses;
    result.courseIdx = courses.findIndex(c => c[0] === result.courseCode && c[1] === result.courseName);
    result.weights = Object.assign({}, result.weights || {});
    result.kind = result.kind === "assignment" ? "assignment" : "lab";
    delete result.lecturer;
    return result;
  }
  let state = restoreState(S.loadState());
  if (!Array.isArray(state.rows) || !state.rows.length) state.rows = freshState().rows;
  if (!Array.isArray(state.teachers)) state.teachers = freshState().teachers;

  /* ---------------- toast ---------------- */
  let toastTimer;
  function toast(msg, action, actionLabel) {
    const t = $("#toast");
    t.textContent = "";
    t.append(document.createTextNode(msg));
    if (action) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = actionLabel || "Undo";
      b.onclick = () => { action(); t.classList.remove("on"); };
      t.append(b);
    }
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), action ? 6000 : 3200);
  }

  /* ---------------- persistence ---------------- */
  let saver;
  function persist() {
    clearTimeout(saver);
    saver = setTimeout(() => S.saveState(state), 300);
  }

  /* ---------------- routing ---------------- */
  const VIEWS = ["dashboard", "cover", "index", "templates", "drafts", "guide"];
  const TITLES = {
    dashboard: "Dashboard",
    cover: "Cover Page Maker",
    index: "Index Page Maker",
    templates: "Templates",
    drafts: "Saved Drafts",
    guide: "Format Guide"
  };

  function route() {
    let v = (location.hash.replace(/^#\//, "") || "dashboard").split("?")[0];
    if (!VIEWS.includes(v)) v = "dashboard";
    $$(".view").forEach(el => el.classList.remove("active"));
    $("#view-" + v).classList.add("active");
    $$(".nav-item").forEach(a => a.classList.toggle("active", a.dataset.view === v));
    $("#pageTitle").textContent = TITLES[v];
    if (v === "dashboard") renderDashboard();
    if (v === "cover") { bindInputs($("#view-cover")); refreshAll(); }
    if (v === "index") renderIndexView();
    if (v === "templates") renderGallery();
    if (v === "drafts") renderDrafts();
    $("#topDept").textContent = state.dept + " — " + (VU.DEPTS[state.dept] || {}).name.replace("Department of ", "").slice(0, 30);
  }
  window.addEventListener("hashchange", route);

  /* sidebar (mobile) */
  $("#menuBtn") && ($("#menuBtn").onclick = () => $(".sidebar").classList.toggle("open"));
  $$(".nav-item").forEach(a => a.addEventListener("click", () => $(".sidebar").classList.remove("open")));

  /* =====================================================
     COVER PAGE VIEW
     ===================================================== */
  const courseSel = $("#courseSel");
  const deptSel = $("#deptSel");

  function fillCourseSelect() {
    const T = VU.DEPTS[state.dept];
    courseSel.innerHTML = "";
    courseSel.append(new Option("Custom course", -1));
    let g = null, lastLabel = "";
    T.courses.forEach((c, i) => {
      let label = "Courses";
      if (state.dept === "CSE") {
        label = i < 8 ? "Year 1 · Semester 1" : i < 16 ? "Year 1 · Semester 2" :
          i < 24 ? "Year 2 · Semester 1" : i < 32 ? "Year 2 · Semester 2" :
          i < 40 ? "Year 3 · Semester 1" : i < 50 ? "Year 3 · Semester 2" :
          i < 59 ? "Year 4 · Semester 1" : i < 65 ? "Year 4 · Option I" :
          i < 70 ? "Year 4 · Semester 2" : "Year 4 · Option II";
      }
      if (label !== lastLabel) {
        g = document.createElement("optgroup"); g.label = label; courseSel.append(g); lastLabel = label;
      }
      g.append(new Option(c[0] + ": " + c[1], i));
    });
    courseSel.value = String(state.courseIdx);
  }

  function fillDeptSelect() {
    deptSel.innerHTML = "";
    Object.keys(VU.DEPTS).forEach(k => deptSel.append(new Option(k, k)));
    deptSel.value = state.dept;
    const idx = $("#idxDept");
    idx.innerHTML = deptSel.innerHTML;
    idx.value = state.dept;
  }

  function fillIndexCourseSelect() {
    const sel = $("#idxCourse");
    const T = VU.DEPTS[state.dept];
    sel.innerHTML = "";
    sel.append(new Option("Custom course", -1));
    T.courses.forEach((c, i) => sel.append(new Option(c[0] + ": " + c[1], i)));
    sel.value = String(state.courseIdx);
  }

  /* bind simple inputs: <input data-bind="path"> */
  function bindInputs(root) {
    root.querySelectorAll("[data-bind]").forEach(el => {
      const key = el.dataset.bind;
      if (el.type === "checkbox") el.checked = !!state[key];
      else el.value = state[key] != null ? state[key] : "";
      if (el.dataset.bound) return;          /* attach listeners only once */
      el.dataset.bound = "1";
      el.addEventListener("input", () => {
        state[key] = el.type === "checkbox" ? el.checked : el.value;
        if (key === "courseCode" || key === "courseName") {
          state.courseIdx = -1; courseSel.value = "-1"; $("#idxCourse").value = "-1";
        }
        if (key === "courseIdx" || key === "dept") state.courseIdx = +courseSel.value;
        persist(); refreshAll();
        if (el.closest("#view-index")) renderIndexPreview();
      });
    });
  }

  /* group members */
  function renderMembers() {
    const box = $("#members");
    box.innerHTML = "";
    state.members.forEach((m, i) => {
      const div = document.createElement("div");
      div.className = "member";
      div.innerHTML = `
        <div class="row3">
          <label>Member ${i + 2} name<input data-m="${i}" data-f="name" value="${esc(m.name || "")}"></label>
          <label>ID<input data-m="${i}" data-f="id" value="${esc(m.id || "")}"></label>
          <label>Designation<input data-m="${i}" data-f="desig" value="${esc(m.desig || "")}"></label>
        </div>`;
      box.append(div);
    });
    $("#memAdd").disabled = state.members.length >= 4;
    $("#memRem").disabled = !state.members.length;
    box.querySelectorAll("input").forEach(inp => {
      inp.addEventListener("input", () => {
        state.members[+inp.dataset.m][inp.dataset.f] = inp.value;
        persist(); refreshAll();
      });
    });
  }
  $("#memAdd").onclick = () => { state.members.push({ name: "", id: "", desig: "" }); renderMembers(); refreshAll(); persist(); };
  $("#memRem").onclick = () => {
    const removed = state.members.pop();
    renderMembers(); refreshAll(); persist();
    toast("Member removed", () => { state.members.push(removed); renderMembers(); refreshAll(); persist(); });
  };

  /* teachers */
  function renderTeachers() {
    const box = $("#teachers");
    box.innerHTML = "";
    state.teachers.slice(0, 2).forEach((t, i) => {
      const div = document.createElement("div");
      div.className = "member";
      div.innerHTML = `
        <div class="row2">
          <label>Teacher ${i + 1} name<input data-t="${i}" data-f="name" value="${esc(t.name || "")}"></label>
          <label>Designation<input data-t="${i}" data-f="desig" value="${esc(t.desig || "")}"></label>
        </div>`;
      box.append(div);
    });
    $("#teachAdd").disabled = state.teachers.length >= 2;
    $("#teachRem").disabled = state.teachers.length <= 1;
    box.querySelectorAll("input").forEach(inp => {
      inp.addEventListener("input", () => {
        state.teachers[+inp.dataset.t][inp.dataset.f] = inp.value;
        persist(); refreshAll();
      });
    });
  }
  $("#teachAdd").onclick = () => { state.teachers.push({ name: "", desig: "" }); renderTeachers(); refreshAll(); persist(); };
  $("#teachRem").onclick = () => {
    const removed = state.teachers.pop();
    renderTeachers(); refreshAll(); persist();
    toast("Teacher removed", () => { state.teachers.push(removed); renderTeachers(); refreshAll(); persist(); });
  };

  const WEIGHT_SECTIONS = [["header", "Header"], ["document", "Report / assignment"],
    ["course", "Course & dates"], ["student", "Your details"], ["group", "Group members"], ["teachers", "Submitted to"], ["body", "Assignment content"]];
  function syncOptions() {
    document.querySelectorAll("[data-kind]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kind === state.kind)));
    const assignment = state.kind === "assignment";
    $("#assignmentCard").hidden = !assignment;
    $("#assignmentPreviewNote").hidden = !assignment || !state.assignmentBody.trim();
    $("#numberLabel").textContent = assignment ? "Assignment no." : "Lab report no.";
    $("#titleLabel").textContent = assignment ? "Assignment title" : "Experiment / report title";
    $("#performanceLabel").hidden = assignment;
    $("#weightControls").querySelectorAll("select").forEach(el => { el.value = state.weights[el.dataset.weight] || "original"; });
  }
  function initOptions() {
    const box = $("#weightControls");
    WEIGHT_SECTIONS.forEach(([key, label]) => {
      const l = document.createElement("label"); l.textContent = label;
      const sel = document.createElement("select"); sel.dataset.weight = key;
      [["original", "Original"], ["regular", "Regular"], ["semibold", "Semi-bold"], ["bold", "Bold"]].forEach(([v, text]) => sel.append(new Option(text, v)));
      sel.addEventListener("change", () => { state.weights[key] = sel.value; persist(); refreshAll(); });
      l.append(sel); box.append(l);
    });
    document.querySelectorAll("[data-kind]").forEach(b => b.addEventListener("click", () => { state.kind = b.dataset.kind; syncOptions(); persist(); refreshAll(); }));
    syncOptions();
  }

  /* template buttons */
  function renderTplButtons() {
    const row = $("#tplRow");
    row.innerHTML = "";
    VU.TEMPLATES.forEach((name, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tpl-btn";
      b.setAttribute("aria-pressed", String(i === state.template));
      const demo = demoState(i);
      b.innerHTML = `<span>${L.toSVG(L.buildCover(demo), { thumb: true })}</span>${name}`;
      b.onclick = () => { state.template = i; persist(); refreshAll(); };
      row.append(b);
    });
  }

  function demoState(tpl) {
    return Object.assign({}, state, {
      template: tpl,
      expName: state.expName || "Experiment name goes here",
      name: state.name || "Student name",
      sid: state.sid || "241311069",
      section: state.section || "B",
      semester: state.semester || "5th",
      batch: state.batch || "34th",
      sub: state.sub,
      teachers: [{ name: "Sumaia Rahman", desig: "Lecturer" }, { name: "Afifa Tasneem Quanita", desig: "Lecturer" }]
    });
  }

  /* live preview */
  function renderCoverPreview() {
    $("#coverPreview").innerHTML = L.toSVG(L.buildCover(state));
  }

  function refreshAll() {
    syncOptions();
    renderCoverPreview();
    renderTplButtons();
    if (state.doc === "index") renderIndexPreview();
  }

  /* cover actions */
  $("#dlCover").onclick = async () => {
    if (!state.name.trim() || !state.expName.trim()) {
      toast(state.kind === "assignment" ? "Fill your name and assignment title first" : "Fill your name and the experiment name first");
      $("#stuName").focus();
      return;
    }
    try {
      await PDF.exportPdf(L.buildCover(state), PDF.coverFilename(state), state.kind === "assignment" ? state.assignmentBody : "", state.weights.body);
      toast("PDF downloaded");
    } catch (e) { console.error(e); toast("Could not create the PDF"); }
  };

  $("#saveDraft").onclick = () => {
    S.saveDraft(state);
    toast("Draft saved");
    renderDashboard();
  };

  $("#resetForm").onclick = () => {
    const backup = JSON.parse(JSON.stringify(state));
    state = freshState();
    syncForm(); refreshAll(); persist();
    toast("Form reset", () => { state = backup; syncForm(); refreshAll(); persist(); });
  };

  /* department / course change */
  deptSel.addEventListener("change", () => {
    state.dept = deptSel.value;
    state.courseIdx = 0;
    [state.courseCode, state.courseName] = VU.DEPTS[state.dept].courses[0];
    syncForm(); persist(); refreshAll(); route();
  });
  courseSel.addEventListener("change", () => {
    state.courseIdx = +courseSel.value;
    if (state.courseIdx >= 0) [state.courseCode, state.courseName] = VU.DEPTS[state.dept].courses[state.courseIdx];
    syncForm(); persist(); refreshAll();
  });

  /* re-apply state to all bound controls (after reset / draft load) */
  function syncForm() {
    fillDeptSelect(); fillCourseSelect(); fillIndexCourseSelect();
    bindInputs($("#view-cover"));
    bindInputs($("#view-index"));
    renderMembers(); renderTeachers(); syncOptions();
    $("#idxDept").value = state.dept;
  }

  /* =====================================================
     INDEX VIEW
     ===================================================== */
  function renderIndexView() {
    fillDeptSelect();
    fillIndexCourseSelect();
    bindInputs($("#view-index"));
    renderIndexRows();
    renderIndexPreview();
  }

  function renderIndexRows() {
    const box = $("#idxRows");
    box.innerHTML = "";
    state.rows.forEach((row, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td><input data-r="${i}" data-c="0" value="${esc(row[0])}" maxlength="20"></td>
        <td><input data-r="${i}" data-c="1" value="${esc(row[1])}" maxlength="120"></td>
        <td><input type="date" data-r="${i}" data-c="2" value="${esc(row[2])}"></td>
        <td><input type="date" data-r="${i}" data-c="3" value="${esc(row[3])}"></td>
        <td><button type="button" class="btn ghost small" data-del="${i}">✕</button></td>`;
      box.append(tr);
    });
    box.querySelectorAll("input").forEach(inp => {
      inp.addEventListener("input", () => {
        state.rows[+inp.dataset.r][+inp.dataset.c] = inp.value;
        persist(); renderIndexPreview();
      });
    });
    box.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
      if (state.rows.length <= 1) return;
      state.rows.splice(+b.dataset.del, 1);
      persist(); renderIndexRows(); renderIndexPreview();
    });
    $("#idxCount").value = state.rows.length;
    $("#idxAdd").disabled = state.rows.length >= 20;
    $("#idxRem").disabled = state.rows.length <= 1;
  }

  function renderIndexPreview() {
    $("#indexPreview").innerHTML = L.toSVG(L.buildIndex(state));
  }

  $("#idxAdd").onclick = () => {
    if (state.rows.length >= 20) return;
    state.rows.push(["", "", "", "", "", ""]);
    persist(); renderIndexRows(); renderIndexPreview();
  };
  $("#idxRem").onclick = () => {
    if (state.rows.length <= 1) return;
    state.rows.pop();
    persist(); renderIndexRows(); renderIndexPreview();
  };
  $("#idxCount").addEventListener("change", e => {
    const n = Math.min(20, Math.max(1, Math.floor(+e.target.value || 1)));
    while (state.rows.length > n) state.rows.pop();
    while (state.rows.length < n) state.rows.push(["", "", "", "", "", ""]);
    persist(); renderIndexRows(); renderIndexPreview();
  });
  $("#idxDept").addEventListener("change", e => {
    state.dept = e.target.value;
    state.courseIdx = 0;
    [state.courseCode, state.courseName] = VU.DEPTS[state.dept].courses[0];
    syncForm(); persist(); renderIndexPreview();
  });
  $("#idxCourse").addEventListener("change", e => {
    state.courseIdx = +e.target.value;
    if (state.courseIdx >= 0) [state.courseCode, state.courseName] = VU.DEPTS[state.dept].courses[state.courseIdx];
    syncForm(); persist(); renderIndexPreview();
  });
  $("#dlIndex").onclick = async () => {
    try {
      await PDF.exportPdf(L.buildIndex(state), PDF.indexFilename(state));
      toast("Index PDF downloaded");
    } catch (e) { console.error(e); toast("Could not create the PDF"); }
  };

  /* =====================================================
     DASHBOARD
     ===================================================== */
  function renderDashboard() {
    const drafts = S.listDrafts();
    $("#statDrafts").textContent = drafts.length;
    $("#statCourses").textContent = VU.DEPTS[state.dept].courses.length;
    const list = $("#recentDrafts");
    list.innerHTML = "";
    if (!drafts.length) {
      list.innerHTML = `<div class="empty">No drafts yet. Fill the cover form and hit <b>Save draft</b> — it stays in this browser.</div>`;
      return;
    }
    drafts.slice(0, 5).forEach(d => {
      const row = document.createElement("div");
      row.className = "draft";
      const when = new Date(d.when).toLocaleString();
      row.innerHTML = `
        <div>
          <div class="d-title">${esc(d.name)}</div>
          <div class="d-meta">${d.state.doc === "index" ? "Index page" : (d.state.kind === "assignment" ? "Assignment" : "Lab report")} • ${when}</div>
        </div>
        <div class="d-actions">
          <button class="btn small" data-load="${d.id}">Open</button>
          <button class="btn small danger" data-del="${d.id}">Delete</button>
        </div>`;
      list.append(row);
    });
    list.querySelectorAll("[data-load]").forEach(b => b.onclick = () => {
      const d = S.getDraft(b.dataset.load);
      if (d) { state = restoreState(d.state); state.doc = d.state.doc || "cover"; syncForm(); refreshAll(); persist(); location.hash = "#/cover"; toast("Draft loaded"); }
    });
    list.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
      S.deleteDraft(b.dataset.del); renderDashboard(); toast("Draft deleted");
    });
  }

  /* =====================================================
     TEMPLATES GALLERY
     ===================================================== */
  function renderGallery() {
    const g = $("#gallery");
    g.innerHTML = "";
    VU.TEMPLATES.forEach((name, i) => {
      const item = document.createElement("div");
      item.className = "g-item";
      item.innerHTML = `
        ${L.toSVG(L.buildCover(demoState(i)), { thumb: true })}
        <div class="g-name">${name}${i === state.template ? " • current" : ""}</div>
        <button class="btn small" data-t="${i}" style="justify-content:center">Use this</button>`;
      g.append(item);
    });
    g.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
      state.template = +b.dataset.t; persist(); refreshAll(); renderGallery();
      toast(VU.TEMPLATES[state.template] + " template selected");
    });
  }

  /* =====================================================
     DRAFTS VIEW
     ===================================================== */
  function renderDrafts() {
    const box = $("#draftList");
    const drafts = S.listDrafts();
    box.innerHTML = "";
    if (!drafts.length) {
      box.innerHTML = `<div class="empty">Nothing saved yet. Create a cover page, then press <b>Save draft</b>.</div>`;
      return;
    }
    drafts.forEach(d => {
      const row = document.createElement("div");
      row.className = "draft";
      const when = new Date(d.when).toLocaleString();
      row.innerHTML = `
        <div>
          <div class="d-title">${esc(d.name)}</div>
          <div class="d-meta">${(VU.DEPTS[d.state.dept] || {}).name} • ${when}</div>
        </div>
        <div class="d-actions">
          <button class="btn small" data-load="${d.id}">Open</button>
          <button class="btn small danger" data-del="${d.id}">Delete</button>
        </div>`;
      box.append(row);
    });
    box.querySelectorAll("[data-load]").forEach(b => b.onclick = () => {
      const d = S.getDraft(b.dataset.load);
      if (d) { state = restoreState(d.state); syncForm(); refreshAll(); persist(); location.hash = "#/cover"; toast("Draft loaded"); }
    });
    box.querySelectorAll("[data-del]").forEach(b => b.onclick = () => {
      S.deleteDraft(b.dataset.del); renderDrafts(); toast("Draft deleted");
    });
  }

  /* =====================================================
     helpers + boot
     ===================================================== */
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  fillDeptSelect();
  fillCourseSelect();
  initOptions();
  bindInputs($("#view-cover"));
  renderMembers();
  renderTeachers();
  renderTplButtons();
  renderCoverPreview();
  route();
})();
