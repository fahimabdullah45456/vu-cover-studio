# VU Cover Studio

Offline A4 lab report and assignment maker for Varendra University. Open `index.html` in a modern browser; no installation or internet required.

## Use
1. Select **Cover Page**, then switch between **Lab report** and **Assignment**. Choose a course preset or type a custom code and title.
2. Fill in your details, the title, and teachers under Submitted to. Choose one of 16 templates, including the new Editorial, Ledger and Atlas designs, and individual text weights for the header, document, course, student, group, teacher and assignment content sections.
3. In Assignment mode, optionally enter plain-text assignment content. Download adds it to A4 pages after the cover; leave it empty for just the cover. The live preview shows the cover only.
4. Download the PDF or save a draft. Index pages remain available separately. Data is saved locally in the browser.

The CSE presets cover all 78 named courses from the Spring 2023-or-later syllabus, including general courses, projects and elective options. Existing saved custom course details are preserved. Other departments retain their original presets.

PDF uses standard Times fonts. Semi-bold is approximated using a light text stroke because the built-in Times PDF font has no native semi-bold face. Assignment body export is plain text in the PDF's built-in Times font; it does not support rich formatting, images, or arbitrary non-Latin scripts.

Classic has the CSE logo on the left and university logo on the right; the department logo is not shown for other departments. `js/layout.js` controls preview/PDF geometry, `js/data.js` contains presets, and the PDF library is bundled in `js/vendor/`.
