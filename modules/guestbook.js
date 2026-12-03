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

    async function loadEntries() {
        try {
            const response = await fetch(`${WORKER_URL}/guestbook`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Không thể mở sổ lưu bút.");

            const entries = Array.isArray(data.entries) ? data.entries : [];
            if (entries.length === 0) {
                entriesContainer.innerHTML = '<p class="guestbook-loading">Sổ lưu bút đang chờ dòng ký ức đầu tiên.</p>';
                return;
            }

            entriesContainer.innerHTML = entries.map(entry => {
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
        } catch (error) {
            entriesContainer.innerHTML = `<p class="guestbook-loading">${escapeText(error.message)}</p>`;
        }
    }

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
            await loadEntries();
        } catch (error) {
            status.textContent = error.message;
            status.className = "guestbook-status error";
        } finally {
            submitButton.disabled = false;
        }
    });

    loadEntries();
}
