/* localStorage persistence — autosave + named drafts */
window.VUStore = (function () {
  const STATE_KEY = "vu.cover.state.v1";
  const DRAFTS_KEY = "vu.cover.drafts.v1";

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const val = JSON.parse(raw);
      return (val && typeof val === "object") ? val : fallback;
    } catch (e) { return fallback; }
  }

  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage full/private mode */ }
  }

  /* ---- working state (autosaved on every change) ---- */
  function loadState() { return readJSON(STATE_KEY, null); }
  function saveState(state) { writeJSON(STATE_KEY, state); }

  /* ---- named drafts ---- */
  function listDrafts() {
    const d = readJSON(DRAFTS_KEY, []);
    return Array.isArray(d) ? d : [];
  }

  function saveDraft(state, name) {
    const drafts = listDrafts();
    const id = "d" + Date.now();
    drafts.unshift({
      id,
      name: name || defaultName(state),
      when: new Date().toISOString(),
      state: JSON.parse(JSON.stringify(state))
    });
    writeJSON(DRAFTS_KEY, drafts.slice(0, 30));   /* keep last 30 */
    return id;
  }

  function getDraft(id) {
    return listDrafts().find(d => d.id === id) || null;
  }

  function deleteDraft(id) {
    writeJSON(DRAFTS_KEY, listDrafts().filter(d => d.id !== id));
  }

  function defaultName(state) {
    const T = VUDATA.DEPTS[state.dept];
    const course = state.courseCode || (T ? (T.courses[state.courseIdx] || ["?"])[0] : "?");
    const label = state.doc === "index" ? "Index" : (state.kind === "assignment" ? "Assignment " : "Lab Report ") + (state.reportNo || 1);
    return (state.name ? state.name + " — " : "") + course + " " + label;
  }

  return { loadState, saveState, listDrafts, saveDraft, getDraft, deleteDraft };
})();
