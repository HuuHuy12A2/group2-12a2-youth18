export function initNavigation() {
    const navibar = document.getElementById("navibar");
    const menu = document.querySelector(".menu");
    if (!navibar || !menu) return;

    window.addEventListener("scroll", () => {
        navibar.classList.toggle("scrolled", window.scrollY > 120);
    });

    menu.addEventListener("click", () => {
        navibar.classList.toggle("show");
        const isOpen = navibar.classList.contains("show");
        menu.classList.toggle("is-open", isOpen);
        menu.setAttribute("aria-label", isOpen ? "Đóng menu" : "Mở menu");
    });

    document.querySelectorAll(".navi").forEach(link => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {
        if (!navibar.contains(event.target) && !menu.contains(event.target)) closeMenu();
    });

    function closeMenu() {
        navibar.classList.remove("show");
        menu.classList.remove("is-open");
        menu.setAttribute("aria-label", "Mở menu");
    }
}
