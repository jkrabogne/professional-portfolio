const fs = require("node:fs");
const path = require("node:path");

const homepage = path.resolve(__dirname, "../index.html");
const template = fs.readFileSync(path.join(__dirname, "navbar.html"), "utf8").trimEnd();
const navbarBlock = /^([ \t]*)<!-- shared navbar -->[\s\S]*?<!-- end shared navbar -->/m;

function insertNavbar(html, outputFile, section = "runbooks") {
    if (!navbarBlock.test(html)) throw new Error("Missing shared navbar markers in " + outputFile);
    const isHome = outputFile === homepage;
    const index = path.relative(path.dirname(outputFile), homepage).split(path.sep).join("/");
    const navbar = template
        .replaceAll("{{home}}", isHome ? "" : index)
        .replaceAll("{{index}}", index)
        .replaceAll("{{projectsCurrent}}", !isHome && section === "projects" ? ' aria-current="location"' : "")
        .replaceAll("{{runbooksCurrent}}", !isHome && section === "runbooks" ? ' aria-current="location"' : "")
        .replaceAll("{{searchHidden}}", isHome ? " hidden" : "");

    const eol = html.includes("\r\n") ? "\r\n" : "\n";
    return html.replace(navbarBlock, (_, indent) =>
        ["<!-- shared navbar -->", ...navbar.split(/\r?\n/), "<!-- end shared navbar -->"]
            .map(line => indent + line).join(eol)
    );
}

module.exports = { insertNavbar };
