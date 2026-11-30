(() => {
  "use strict";

  function initializeReader() {
    const checklist = document.querySelector("[data-rr-key]");
    const counter = document.querySelector("[data-rr-counter]");
    if (checklist && counter) {
      const key = "project-checklist:" + checklist.dataset.rrKey;
      const inputs = [...checklist.querySelectorAll('input[type="checkbox"]')];
      let saved = [];
      try {
        const value = JSON.parse(sessionStorage.getItem(key) || "[]");
        if (Array.isArray(value)) saved = value;
      } catch { /* The checklist also works when the browser disables storage. */ }
      inputs.forEach((input, index) => { input.checked = saved[index] === true; });
      const updateCounter = () => {
        counter.textContent = inputs.filter((input) => input.checked).length + " of " + inputs.length + " checked";
      };
      updateCounter();
      counter.hidden = false;
      checklist.addEventListener("change", () => {
        updateCounter();
        try {
          sessionStorage.setItem(key, JSON.stringify(inputs.map((input) => input.checked)));
        } catch { /* Keep the selections in this page when storage is unavailable. */ }
      });
    }

    let printState = null;
    window.addEventListener("beforeprint", () => {
      if (printState || document.body.classList.contains("rr-print-record")) return;
      printState = [...document.querySelectorAll(".chapter-list details:not([open])")];
      printState.forEach((details) => { details.open = true; });
    });
    window.addEventListener("afterprint", () => {
      printState?.forEach((details) => { details.open = false; });
      printState = null;
      document.body.classList.remove("rr-print-record");
    });

    const fullRunbook = document.getElementById("print-runbook");
    if (fullRunbook && typeof window.print === "function") {
      fullRunbook.hidden = false;
      fullRunbook.addEventListener("click", () => window.print());
    }

    const printButton = document.querySelector("[data-rr-print]");
    if (printButton && typeof window.print === "function") {
      printButton.hidden = false;
      printButton.addEventListener("click", () => {
        document.body.classList.add("rr-print-record");
        window.print();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeReader, { once: true });
  } else {
    initializeReader();
  }
})();
