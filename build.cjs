const fs = require("node:fs");
const path = require("node:path");
const { insertNavbar } = require("./partials/render-navbar.cjs");

for (const name of ["index.html", "runbook.html", "storage-health.html"]) {
    const file = path.join(__dirname, name);
    const html = fs.readFileSync(file, "utf8");
    const updated = insertNavbar(html, file);
    if (updated !== html) fs.writeFileSync(file, updated);
}

// Volume 02 also packages its theme and images for standalone reading.
require("./domain-removal-project/build.cjs");
