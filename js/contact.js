(() => {
    const address = document.getElementById("contact-email");
    const copyButton = document.getElementById("copy-email");
    const feedback = document.querySelector(".contact-feedback");

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(address.textContent.trim());
            feedback.textContent = "Email address copied.";
        } catch {
            const range = document.createRange();
            range.selectNodeContents(address);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            feedback.textContent = "Use your device’s Copy command to copy the selected address.";
        }
    });
    copyButton.hidden = false;
})();
