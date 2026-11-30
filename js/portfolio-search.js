const searchForm = document.querySelector(".portfolio-search");
const queryInput = searchForm.querySelector("input");
const clearButton = searchForm.querySelector(".search-clear");
const resultPanel = searchForm.querySelector(".search-panel");
const statusText = searchForm.querySelector(".search-status");
const resultList = searchForm.querySelector(".search-results");

const entries = new Map();
const categories = new Map();

function clean(text) {
    return text.trim().replace(/\s+/g, " ");
}

function addEntry(href, title, category, description) {
    const keywords = clean([title, category, description].join(" ")).toLowerCase();
    const existing = entries.get(href);
    if (existing) {
        existing.keywords += " " + keywords;
        return;
    }
    entries.set(href, { href, title: clean(title), category, keywords });
}

for (const link of document.querySelectorAll('.nav-links a[href^="#"]')) {
    const section = document.getElementById(link.hash.slice(1));
    const category = clean(link.textContent);
    categories.set(section.id, category);
    const heading = section.querySelector("h1, h2");
    const summary = Array.from(section.querySelectorAll(":scope > p, :scope > h2, :scope > .availability, :scope > .button"))
        .map(element => element.textContent).join(" ");
    addEntry(link.hash, heading.textContent, "Section", category + " " + summary);
}

// Index cards first so updates about the same runbook add keywords to its canonical title.
for (const article of [...document.querySelectorAll(".card"), ...document.querySelectorAll(".update-entry")]) {
    const section = article.closest("section");
    const href = article.querySelector("a[href]")?.getAttribute("href") || "#" + article.id;
    addEntry(href, article.querySelector("h3").textContent, categories.get(section.id), article.textContent);
}

function renderResults() {
    const query = clean(queryInput.value).toLowerCase();
    resultPanel.hidden = !query;
    resultList.replaceChildren();
    resultList.hidden = true;
    clearButton.hidden = !queryInput.value;
    if (!query) {
        statusText.textContent = "";
        return;
    }

    const words = query.split(" ");
    const matches = Array.from(entries.values()).filter(entry =>
        words.every(word => entry.keywords.includes(word))
    );
    function titleRank(entry) {
        const title = entry.title.toLowerCase();
        if (title === query) return 0;
        if (title.includes(query)) return 1;
        return 2;
    }
    matches.sort((left, right) => titleRank(left) - titleRank(right));

    for (const entry of matches) {
        const item = document.createElement("li");
        const link = document.createElement("a");
        const category = document.createElement("span");
        link.href = entry.href;
        category.textContent = entry.category;
        link.append(category, entry.title);
        item.append(link);
        resultList.append(item);
    }
    statusText.textContent = matches.length
        ? matches.length + (matches.length === 1 ? " result" : " results")
        : "No results. Try a different search.";
    resultList.hidden = matches.length === 0;
}

function clearSearch() {
    queryInput.value = "";
    renderResults();
    queryInput.focus();
}

queryInput.addEventListener("input", renderResults);
clearButton.addEventListener("click", clearSearch);
searchForm.addEventListener("keydown", event => {
    if (event.key === "Escape" && queryInput.value) {
        event.preventDefault();
        clearSearch();
    }
});
searchForm.addEventListener("submit", event => {
    event.preventDefault();
    resultList.querySelector("a")?.focus();
});
window.addEventListener("pageshow", renderResults);
searchForm.hidden = false;
