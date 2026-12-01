{
    const nav = document.querySelector(".portfolio-nav");
    // Wrapped links and the search field can change the height after the first layout.
    function updateNavHeight() {
        document.documentElement.style.setProperty("--portfolio-nav-height", nav.offsetHeight + "px");
    }

    updateNavHeight();
    new ResizeObserver(updateNavHeight).observe(nav);
}
