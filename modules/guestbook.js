const WORKER_URL = "https://media-upload-api.contactwithus12a2.workers.dev";
let recaptchaScriptPromise;

async function getRecaptchaToken() {
    const siteKey = document.querySelector('meta[name="recaptcha-site-key"]')?.content.trim();
    if (!siteKey) throw new Error("Sổ lưu bút chưa được cấu hình reCAPTCHA. Vui lòng liên hệ quản trị viên.");

    if (!recaptchaScriptPromise) {
        recaptchaScriptPromise = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
            script.async = true;
            script.onload = () => {
                if (!window.grecaptcha?.ready) {
                    recaptchaScriptPromise = null;
                    reject(new Error("reCAPTCHA không khởi tạo được. Vui lòng thử lại."));
                    return;
                }
                window.grecaptcha.ready(resolve);
            };
            script.onerror = () => {
                recaptchaScriptPromise = null;
                reject(new Error("Không tải được reCAPTCHA. Kiểm tra kết nối rồi thử lại."));
            };
            document.head.appendChild(script);
        });
    }

    await recaptchaScriptPromise;
    return window.grecaptcha.execute(siteKey, { action: "guestbook" });
}

function escapeText(value) {
    return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

export function initGuestbook() {
    const form = document.getElementById("guestbookForm");
    if (!form) return;

    const nameInput = document.getElementById("guestbookName");
    const messageInput = document.getElementById("guestbookMessage");
    const submitButton = document.getElementById("guestbookSubmit");
    const status = document.getElementById("guestbookStatus");
    const entriesContainer = document.getElementById("guestbookEntries");
    const popup = document.getElementById("guestbookPopup");
    const openButton = document.getElementById("openGuestbook");
    const closeButton = document.getElementById("closeGuestbook");
    const prevButton = document.getElementById("guestbookPrev");
    const nextButton = document.getElementById("guestbookNext");
    const pageLabel = document.getElementById("guestbookPageLabel");
    const pageForm = document.getElementById("guestbookPageForm");
    const pageInput = document.getElementById("guestbookPageInput");
    const pageSize = 6;
    const batchSize = 30;
    const loadedChunks = new Map();
    let currentPage = 1;
    let totalPages = 1;
    let totalCount = 0;
    let loading = false;
    let loadError = "";
    let entriesLoaded = false;
    let firstBatchPromise = null;

    function openPopup() {
        popup.hidden = false;
        document.body.classList.add("lock");
        closeButton.focus();
        if (!entriesLoaded && !loading) loadFirstBatch();
    }

    function closePopup() {
        if (popup.hidden) return;
        popup.hidden = true;
        document.body.classList.remove("lock");
        openButton.focus();
    }

    function renderPage() {
        const pageStart = (currentPage - 1) * pageSize;
        const chunkPage = Math.floor(pageStart / batchSize) + 1;
        const chunkEntries = loadedChunks.get(chunkPage) || [];
        const pageEntries = chunkEntries.slice(pageStart % batchSize, pageStart % batchSize + pageSize);
        pageLabel.textContent = `Trang ${currentPage} / ${totalPages}`;
        pageInput.value = String(currentPage);
        pageInput.max = String(totalPages);
        pageInput.disabled = loading || totalCount === 0;

        if (loading) {
            entriesContainer.innerHTML = '<p class="guestbook-loading">Đang mở sổ lưu bút…</p>';
            pageLabel.textContent = "Đang tải…";
            prevButton.disabled = true;
            nextButton.disabled = true;
            pageForm.querySelector("button").disabled = true;
            return;
        }

        if (loadError && !loadedChunks.has(chunkPage)) {
            entriesContainer.innerHTML = `<p class="guestbook-loading">${escapeText(loadError)}</p>`;
            pageLabel.textContent = "Không thể tải";
            prevButton.disabled = true;
            nextButton.disabled = true;
            pageForm.querySelector("button").disabled = true;
            return;
        }

        if (totalCount === 0) {
            entriesContainer.innerHTML = '<p class="guestbook-loading">Sổ lưu bút đang chờ dòng ký ức đầu tiên.</p>';
            prevButton.disabled = true;
            nextButton.disabled = true;
            pageForm.querySelector("button").disabled = true;
            return;
        }

        entriesContainer.innerHTML = pageEntries.map(entry => {
            const createdAt = new Date(entry.createdAt);
            const dateLabel = Number.isNaN(createdAt.getTime())
                ? ""
                : createdAt.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

            return `
                <article class="guestbook-entry">
                    <strong>${escapeText(entry.name)}</strong>
                    <p>${escapeText(entry.message)}</p>
                    ${dateLabel ? `<time datetime="${escapeText(entry.createdAt)}">${dateLabel}</time>` : ""}
                </article>`;
        }).join("");

        if (loadError) {
            entriesContainer.insertAdjacentHTML("beforeend", `<p class="guestbook-loading">${escapeText(loadError)}</p>`);
        }
        prevButton.disabled = currentPage <= 1;
        nextButton.disabled = currentPage >= totalPages;
        pageForm.querySelector("button").disabled = false;
    }

    async function fetchChunk(chunkPage, refresh = false) {
        const query = new URLSearchParams({
            page: String(chunkPage),
            limit: String(batchSize)
        });
        if (refresh) query.set("refresh", "1");
        const response = await fetch(`${WORKER_URL}/guestbook?${query}`);
        const data = await response.json();
        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Không thể mở sổ lưu bút.");
        }
        if (!Array.isArray(data.entries) || !Number.isInteger(data.totalCount) || data.totalCount < 0) {
            throw new Error("Dữ liệu sổ lưu bút không hợp lệ.");
        }
        return data;
    }

    async function loadFirstBatch(refresh = false) {
        if (firstBatchPromise) {
            await firstBatchPromise;
            if (!refresh) return;
        }
        loading = true;
        loadError = "";
        renderPage();
        firstBatchPromise = (async () => {
            try {
                const data = await fetchChunk(1, refresh);
                loadedChunks.clear();
                loadedChunks.set(1, data.entries);
                totalCount = data.totalCount;
                totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
                currentPage = 1;
                entriesLoaded = true;
            } catch (error) {
                entriesLoaded = loadedChunks.has(1);
                loadError = error.message;
            }
        })();
        try {
            await firstBatchPromise;
        } finally {
            firstBatchPromise = null;
            loading = false;
            renderPage();
        }
    }

    async function loadChunk(chunkPage) {
        if (loadedChunks.has(chunkPage)) return;
        const data = await fetchChunk(chunkPage);
        const resolvedChunkPage = Number.isInteger(data.page) && data.page > 0 ? data.page : chunkPage;
        loadedChunks.set(resolvedChunkPage, data.entries);
        totalCount = data.totalCount;
        totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    }

    async function navigateToPage(page) {
        if (loading || !Number.isInteger(page) || page < 1 || page > totalPages) return;
        loading = true;
        loadError = "";
        renderPage();
        try {
            const targetIndex = (page - 1) * pageSize;
            const targetChunk = Math.floor(targetIndex / batchSize) + 1;
            await loadChunk(targetChunk);
            const resolvedPage = Math.min(page, totalPages);
            const resolvedIndex = (resolvedPage - 1) * pageSize;
            const resolvedChunk = Math.floor(resolvedIndex / batchSize) + 1;
            await loadChunk(resolvedChunk);
            const resolvedChunkEntries = loadedChunks.get(resolvedChunk) || [];
            if (resolvedIndex % batchSize < resolvedChunkEntries.length || (resolvedPage === 1 && totalCount === 0)) {
                currentPage = resolvedPage;
            } else {
                throw new Error("Không thể tải thêm lời nhắn. Vui lòng thử lại.");
            }
        } catch (error) {
            loadError = error.message;
        } finally {
            loading = false;
            renderPage();
        }
    }

    openButton?.addEventListener("click", openPopup);
    closeButton?.addEventListener("click", closePopup);
    popup?.addEventListener("click", event => {
        if (event.target === popup) closePopup();
    });
    prevButton?.addEventListener("click", () => {
        if (currentPage > 1) navigateToPage(currentPage - 1);
    });
    nextButton?.addEventListener("click", () => {
        if (currentPage < totalPages) navigateToPage(currentPage + 1);
    });
    pageInput.addEventListener("input", () => pageInput.setCustomValidity(""));
    pageForm.addEventListener("submit", event => {
        event.preventDefault();
        const requestedPage = pageInput.valueAsNumber;
        if (!Number.isInteger(requestedPage) || requestedPage < 1 || requestedPage > totalPages) {
            pageInput.setCustomValidity(`Nhập số trang từ 1 đến ${totalPages}.`);
            pageInput.reportValidity();
            return;
        }
        pageInput.setCustomValidity("");
        navigateToPage(requestedPage);
    });

    document.addEventListener("keydown", event => {
        if (popup.hidden) return;
        if (event.key === "Escape") {
            event.preventDefault();
            closePopup();
            return;
        }
        if (event.key !== "Tab") return;

        const focusable = [...popup.querySelectorAll(
            "button:not(:disabled), [href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])"
        )].filter(element => !element.closest("[hidden]") && element.getClientRects().length > 0);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const name = nameInput.value.trim();
        const message = messageInput.value.trim();

        if (name.length < 2) {
            status.textContent = "Vui lòng nhập tên từ 2 ký tự.";
            status.className = "guestbook-status error";
            nameInput.focus();
            return;
        }
        if (message.length < 3) {
            status.textContent = "Lời nhắn cần có ít nhất 3 ký tự.";
            status.className = "guestbook-status error";
            messageInput.focus();
            return;
        }

        submitButton.disabled = true;
        status.textContent = "Đang ghi vào sổ lưu bút...";
        status.className = "guestbook-status";

        try {
            const recaptchaToken = await getRecaptchaToken();
            const response = await fetch(`${WORKER_URL}/guestbook`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, message, recaptchaToken })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Không thể gửi lời nhắn.");

            form.reset();
            status.textContent = data.message || "Đã lưu lời nhắn.";
            status.className = "guestbook-status success";
            currentPage = 1;
            await loadFirstBatch(true);
        } catch (error) {
            status.textContent = error.message;
            status.className = "guestbook-status error";
        } finally {
            submitButton.disabled = false;
        }
    });

    loadFirstBatch();
}
