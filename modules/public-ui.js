export function initScrollReveal() {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    document.body.classList.add("scroll-reveal-ready");
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
        });
    }, { rootMargin: "0px 0px -4% 0px", threshold: 0.08 });

    document.querySelectorAll(".sidebar, .content-card, .section-header, .upload-area").forEach(element => {
        observer.observe(element);
    });
}

export function initContentToggles() {
    document.querySelectorAll(".toggle").forEach(toggle => {
        toggle.addEventListener("click", event => {
            event.preventDefault();
            const content = toggle.previousElementSibling;
            if (!content) return;
            content.classList.toggle("expanded");
            toggle.textContent = content.classList.contains("expanded") ? "Thu gọn" : "Xem thêm";
        });
    });
}

export function initHomeButton() {
    const homeButton = document.getElementById("homeBtn");
    if (!homeButton) return;

    homeButton.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
        });
    });

    let hideTimeout;
    window.addEventListener("scroll", () => {
        clearTimeout(hideTimeout);
        if (window.scrollY > 200) {
            homeButton.style.display = "flex";
            homeButton.style.opacity = "1";
        } else {
            homeButton.style.opacity = "0";
            hideTimeout = setTimeout(() => {
                homeButton.style.display = "none";
            }, 200);
        }
    });
}
