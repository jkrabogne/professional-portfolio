const fs = require("node:fs");
const path = require("node:path");
const { renderReader } = require("./render-reader.cjs");

const portfolio = path.resolve(__dirname, "..");
const output = path.join(__dirname, "dist");
const data = require("./procedure.cjs");
const template = fs.readFileSync(path.join(__dirname, "page.html"), "utf8");
const html = template.replace("<!-- PROCEDURE_CONTENT -->", () => renderReader(data));

// Package the portfolio's runbook theme with this volume so the reader also works offline.
const styles = ["style.css", "runbook.css"].map(name =>
  fs.readFileSync(path.join(portfolio, "css", name), "utf8")
);
fs.writeFileSync(path.join(output, "style.css"), styles.join("\n"));
fs.copyFileSync(path.join(portfolio, "js", "runbook.js"), path.join(output, "app.js"));
fs.writeFileSync(path.join(output, "index.html"), html);
