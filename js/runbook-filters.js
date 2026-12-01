(() => {
    const filters = document.querySelector(".runbook-filters");
    const buttons = filters.querySelectorAll("button[data-filter]");
    const entries = document.querySelectorAll("#runbook-list [data-category]");
    const status = document.querySelector(".runbook-filter-status");

    function selectCategory(selected) {
        const category = selected.dataset.filter;
        let shown = 0;
        for (const entry of entries) {
            entry.hidden = category !== "all" && entry.dataset.category !== category;
            if (!entry.hidden) shown++;
        }
        for (const button of buttons) {
            button.setAttribute("aria-pressed", String(button === selected));
        }
        status.textContent = shown === 1 ? "1 runbook shown." : shown + " runbooks shown.";
    }

    for (const button of buttons) {
        button.addEventListener("click", () => selectCategory(button));
    }
    filters.hidden = false;
})();
