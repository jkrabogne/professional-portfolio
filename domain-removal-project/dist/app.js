const menu = document.querySelector(".chapter-menu");
const chapterLinks = [...menu.querySelectorAll("a")];
const chapters = [...document.querySelectorAll(".chapter")];
const portfolioNav = document.querySelector(".portfolio-nav");
const narrowScreen = window.matchMedia("(max-width: 850px)");

function sizeMenu() {
    menu.open = !narrowScreen.matches;
}

sizeMenu();
narrowScreen.addEventListener("change", sizeMenu);

// Open the transcript for both incoming deep links and links within the page.
function openTranscript(hash) {
    const target = document.getElementById(hash.slice(1));
    const entry = target?.closest("details.entry");
    if (entry) entry.open = true;
}

openTranscript(window.location.hash);
window.addEventListener("hashchange", () => openTranscript(window.location.hash));
document.addEventListener("click", event => {
    const link = event.target.closest("a[href^='#']");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    openTranscript(link.hash);
    if (narrowScreen.matches && menu.contains(link)) menu.open = false;
    if (link.hash === "#reader") menu.open = true;
});

// Reflect the chapter at the top of the reading area, including very tall chapters.
let scheduled = false;
let activeIndex = -1;
function markChapter() {
    scheduled = false;
    const headerHeight = portfolioNav.offsetHeight;
    const threshold = headerHeight + (window.innerHeight - headerHeight) * .3;
    let index = 0;
    for (let i = 1; i < chapters.length; i += 1) {
        if (chapters[i].getBoundingClientRect().top > threshold) break;
        index = i;
    }
    if (index === activeIndex) return;
    chapterLinks[activeIndex]?.removeAttribute("aria-current");
    chapterLinks[index].setAttribute("aria-current", "location");
    activeIndex = index;
}

function scheduleMark() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(markChapter);
}

markChapter();
window.addEventListener("scroll", scheduleMark, { passive: true });
window.addEventListener("resize", scheduleMark);
document.addEventListener("toggle", scheduleMark, true);
