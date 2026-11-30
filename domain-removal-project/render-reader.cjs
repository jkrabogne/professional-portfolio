"use strict";

const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => escapes[character]);
}

function rows(items, render) {
  return items.map(render).join("\n");
}

function commandBlock(code) {
  return `<pre tabindex="0" aria-label="PowerShell example"><code>${escapeHtml(code)}</code></pre>`;
}

function renderBlock(block) {
  const grid = block.columns ? `
    <div class="table-scroll" tabindex="0" role="region" aria-label="${escapeHtml(block.title)}">
      <table><thead><tr>${rows(block.columns, (col) => `<th scope="col">${escapeHtml(col)}</th>`)}</tr></thead>
      <tbody>${rows(block.rows, (row) => `<tr>${rows(row, (cell) => `<td>${escapeHtml(cell)}</td>`)}</tr>`)}</tbody></table>
    </div>` : "";
  return `<h3>${escapeHtml(block.title)}</h3>
    ${block.text ? `<p>${escapeHtml(block.text)}</p>` : ""}
    ${block.items ? `<ul>${rows(block.items, (item) => `<li>${escapeHtml(item)}</li>`)}</ul>` : ""}
    ${block.code ? commandBlock(block.code) : ""}
    ${grid}`;
}

function renderEntries(entries, family) {
  return rows(entries, (entry, index) => {
    const isPhase = family === "phase";
    const marker = isPhase ? `Phase ${index + 1}` : escapeHtml(entry.pages);
    return `<details class="entry" id="${family}-${escapeHtml(entry.id)}">
      <summary>
        <span class="entry-id">${marker}</span>
        <span class="entry-title">${escapeHtml(entry.title)}</span>
      </summary>
      <div class="entry-body">
        <p>${escapeHtml(entry.summary)}</p>
        ${isPhase ? `<p class="source-note">Source ${escapeHtml(entry.pages)}</p>` : ""}
        ${rows(entry.blocks, renderBlock)}
      </div>
    </details>`;
  });
}

function section(number, id, title, content) {
  return `<section class="chapter" id="${id}" aria-labelledby="${id}-title">
    <h2 id="${id}-title"><span class="chapter-number">${number}</span> ${title}</h2>
    ${content}
  </section>`;
}

function renderReader(data) {
  const checkKey = escapeHtml(`${data.meta.id}-${data.meta.version}`);
  const commandList = `<details class="entry" id="powershell-examples">
    <summary><span class="entry-id">Appendix A</span><span class="entry-title">PowerShell examples (${data.commands.length})</span></summary>
    <div class="entry-body">${rows(data.commands, (item) => renderBlock({ title: item.title, text: item.note, code: item.code }))}</div>
  </details>`;
  const checklist = `<output class="rr-count" aria-live="polite" data-rr-counter hidden>0 of ${data.checklist.length} checked</output>
  <fieldset class="rr-checks" aria-labelledby="checklist-title" data-rr-key="${checkKey}">
    ${rows(data.checklist, (item) => `<label class="rr-check"><input type="checkbox" autocomplete="off"><span>${escapeHtml(item)}</span></label>`)}
  </fieldset>`;
  const worksheet = `<button class="rr-print" type="button" data-rr-print hidden>Print blank record</button>
    <div class="table-scroll" tabindex="0" role="region" aria-label="Blank change record">
      <table class="rr-record">
        <thead><tr><th scope="col">Record field</th><th scope="col">Entry</th></tr></thead>
        <tbody>${rows(data.recordFields, (field) => `<tr><th scope="row">${escapeHtml(field)}</th><td></td></tr>`)}</tbody>
      </table>
    </div>`;
  return [
    section("02", "procedure", "Domain removal procedure", renderEntries(data.phases, "phase")),
    section("03", "reference", "Technical reference", renderEntries(data.reference, "ref")),
    section("04", "commands", "PowerShell commands", commandList),
    section("05", "checklist", "Completion checklist", checklist),
    section("06", "change-record", "Change record", worksheet)
  ].join("\n");
}

module.exports = renderReader;
module.exports.renderReader = renderReader;
