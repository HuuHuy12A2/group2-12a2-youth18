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
        menu.setAttribute("aria-expanded", String(isOpen));
    });

    document.querySelectorAll(".navi, #openGallery").forEach(link => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {
        if (!navibar.contains(event.target) && !menu.contains(event.target)) closeMenu();
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && navibar.classList.contains("show")) {
            closeMenu();
            menu.focus();
        }
    });

    function closeMenu() {
        navibar.classList.remove("show");
        menu.classList.remove("is-open");
        menu.setAttribute("aria-label", "Mở menu");
        menu.setAttribute("aria-expanded", "false");
    }
}
