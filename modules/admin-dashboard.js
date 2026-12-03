const WORKER_URL = "https://media-upload-api.contactwithus12a2.workers.dev";

async function parseResponse(response) {
    const text = await response.text();
    if (!text) return {};
    try {
        return JSON.parse(text);
    } catch {
        return { error: text };
    }
}

function getAdminPassword() {
    return document.getElementById("adminPassword")?.value.trim() || "";
}

export async function loadAdminDashboard() {
    await Promise.all([
        loadMediaCount(),
        loadGuestbookAdmin(),
        loadApprovedSubAlbums(),
        loadRecentActivity()
    ]);
}

async function loadMediaCount() {
    const target = document.getElementById("overviewMedia");
    if (!target) return;
    try {
        const response = await fetch("data/media.json");
        if (!response.ok) throw new Error("Không thể đọc thư viện media.");
        const media = await response.json();
        target.textContent = Array.isArray(media) ? String(media.length) : "0";
    } catch {
        target.textContent = "—";
    }
}

export async function loadGuestbookAdmin() {
    const list = document.getElementById("guestbookAdminList");
    const count = document.getElementById("overviewGuestbook");
    if (!list) return;

    list.innerHTML = "<p>Đang tải sổ lưu bút…</p>";
    try {
        const response = await fetch(`${WORKER_URL}/guestbook`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Không thể tải sổ lưu bút.");

        const entries = Array.isArray(data.entries) ? data.entries : [];
        if (count) count.textContent = String(entries.length);
        list.innerHTML = "";

        if (entries.length === 0) {
            list.innerHTML = "<p>Chưa có lời lưu bút.</p>";
            return;
        }

        entries.forEach(entry => {
            const item = document.createElement("div");
            item.className = "guestbook-admin-item";

            const person = document.createElement("strong");
            person.textContent = entry.name;

            const message = document.createElement("p");
            message.textContent = entry.message;

            const time = document.createElement("time");
            const date = new Date(entry.createdAt);
            time.textContent = Number.isNaN(date.getTime()) ? "" : date.toLocaleString("vi-VN");

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "guestbook-delete";
            remove.textContent = "Xóa";
            remove.addEventListener("click", () => deleteGuestbookEntry(entry.id));

            item.append(person, message, time, remove);
            list.appendChild(item);
        });
    } catch (error) {
        list.innerHTML = "";
        const message = document.createElement("p");
        message.textContent = error.message;
        list.appendChild(message);
    }
}

async function loadSubAlbumRequests() {
    const list = document.getElementById("subAlbumRequestList");
    if (!list) return;

    const password = getAdminPassword();
    if (!password) {
        list.innerHTML = "<p>Đăng nhập để xem yêu cầu album con.</p>";
        return;
    }

    list.innerHTML = "<p>Đang tải yêu cầu album con…</p>";
    try {
        const response = await fetch(`${WORKER_URL}/subalbums/pending`, {
            headers: { "Authorization": `Bearer ${password}` }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Không thể tải yêu cầu album con.");
        const requests = Array.isArray(data.subalbums) ? data.subalbums : [];
        list.innerHTML = "";

        if (requests.length === 0) {
            list.innerHTML = "<p>Chưa có yêu cầu album con.</p>";
            return;
        }

        requests.forEach(request => {
            const item = document.createElement("article");
            item.className = "subalbum-admin-item";
            const title = document.createElement("strong");
            title.textContent = request.name;
            const description = document.createElement("p");
            description.textContent = request.description || "Không có mô tả.";
            const count = document.createElement("span");
            count.textContent = `${Array.isArray(request.sourceUrls) ? request.sourceUrls.length : 0} source được liên kết`;
            const actions = document.createElement("div");
            actions.className = "subalbum-admin-actions";

            const approve = document.createElement("button");
            approve.type = "button";
            approve.textContent = "Duyệt";
            approve.addEventListener("click", () => decideSubAlbum(request.id, "approve"));

            const reject = document.createElement("button");
            reject.type = "button";
            reject.textContent = "Từ chối";
            reject.addEventListener("click", () => decideSubAlbum(request.id, "reject"));

            actions.append(approve, reject);
            item.append(title, description, count, actions);
            list.appendChild(item);
        });
    } catch (error) {
        list.textContent = error.message;
    }
}

async function loadApprovedSubAlbums() {
    const list = document.getElementById("approvedSubAlbumList");
    if (!list) return;
    const password = getAdminPassword();
    if (!password) {
        list.textContent = "Đăng nhập để xem album con đã duyệt.";
        return;
    }

    list.textContent = "Đang tải album con…";
    try {
        const response = await fetch(`${WORKER_URL}/subalbums/admin`, {
            headers: { "Authorization": `Bearer ${password}` }
        });
        const data = await parseResponse(response);
        if (!response.ok) throw new Error(data.error || "Không thể tải danh sách album con.");
        const albums = Array.isArray(data.subalbums) ? data.subalbums : [];
        list.innerHTML = "";
        if (albums.length === 0) {
            list.textContent = "Chưa có album con được duyệt.";
            return;
        }

        albums.forEach(album => {
            const row = document.createElement("article");
            row.className = "admin-data-row";
            const name = document.createElement("strong");
            name.textContent = album.name;
            const description = document.createElement("p");
            description.textContent = album.description || "Không có mô tả.";
            const meta = document.createElement("span");
            meta.className = "admin-data-meta";
            const createdAt = new Date(album.createdAt);
            const createdLabel = Number.isNaN(createdAt.getTime())
                ? ""
                : createdAt.toLocaleDateString("vi-VN");
            meta.textContent = `${album.sourceCount} media${createdLabel ? ` · tạo ${createdLabel}` : ""}`;
            row.append(name, description, meta);
            list.appendChild(row);
        });
    } catch (error) {
        list.textContent = error.message;
    }
}

async function loadRecentActivity() {
    const list = document.getElementById("adminActivityList");
    if (!list) return;
    const password = getAdminPassword();
    if (!password) {
        list.textContent = "Đăng nhập để xem nhật ký hoạt động.";
        return;
    }

    list.textContent = "Đang tải nhật ký…";
    try {
        const response = await fetch(`${WORKER_URL}/activity`, {
            headers: { "Authorization": `Bearer ${password}` }
        });
        const data = await parseResponse(response);
        if (!response.ok) throw new Error(data.error || "Không thể tải nhật ký hoạt động.");
        const activity = Array.isArray(data.activity) ? data.activity : [];
        list.innerHTML = "";
        if (activity.length === 0) {
            list.textContent = "Chưa có hoạt động được ghi nhận.";
            return;
        }

        const labels = {
            "submission-created": "Khách gửi media",
            "submission-approved": "Admin duyệt media",
            "submission-rejected": "Admin từ chối media",
            "subalbum-requested": "Khách đề xuất album con",
            "subalbum-approved": "Admin duyệt album con",
            "subalbum-rejected": "Admin từ chối album con"
        };
        activity.forEach(event => {
            const row = document.createElement("article");
            row.className = "admin-data-row admin-activity-row";
            const action = document.createElement("strong");
            action.textContent = labels[event.action] || "Hoạt động";
            const target = document.createElement("p");
            target.textContent = event.targetName || event.targetId || "Không rõ mục";
            const time = document.createElement("time");
            const date = new Date(event.createdAt);
            time.textContent = Number.isNaN(date.getTime()) ? "" : date.toLocaleString("vi-VN");
            row.append(action, target, time);
            list.appendChild(row);
        });
    } catch (error) {
        list.textContent = error.message;
    }
}

async function decideSubAlbum(id, action) {
    const password = getAdminPassword();
    if (!password) return;
    try {
        const response = await fetch(`${WORKER_URL}/subalbums/${action}`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${password}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id })
        });
        const data = await parseResponse(response);
        if (!response.ok) throw new Error(data.error || "Không thể xử lý album con.");
        await loadSubAlbumRequests();
        await loadAdminDashboard();
        if (data.activityWarning) {
            const activityList = document.getElementById("adminActivityList");
            const warning = document.createElement("p");
            warning.textContent = data.activityWarning;
            activityList?.prepend(warning);
        }
    } catch (error) {
        const list = document.getElementById("subAlbumRequestList");
        if (!list) return;
        const message = document.createElement("p");
        message.textContent = error.message;
        list.prepend(message);
    }
}

async function deleteGuestbookEntry(id) {
    const password = getAdminPassword();
    if (!password) return;

    try {
        const response = await fetch(`${WORKER_URL}/guestbook`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${password}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id })
        });
        const data = await parseResponse(response);
        if (!response.ok) throw new Error(data.error || "Không thể xóa lời lưu bút.");
        await loadGuestbookAdmin();
    } catch (error) {
        const list = document.getElementById("guestbookAdminList");
        if (!list) return;
        const message = document.createElement("p");
        message.textContent = error.message;
        list.prepend(message);
    }
}

export function initAdminDashboard() {
    const refresh = document.getElementById("refreshGuestbookAdmin");
    refresh?.addEventListener("click", loadGuestbookAdmin);
    const subAlbumRefresh = document.getElementById("refreshSubAlbumsAdmin");
    subAlbumRefresh?.addEventListener("click", loadSubAlbumRequests);
    document.getElementById("refreshApprovedSubAlbums")?.addEventListener("click", loadApprovedSubAlbums);
    document.getElementById("refreshAdminActivity")?.addEventListener("click", loadRecentActivity);
    window.addEventListener("admin-auth-ready", () => {
        loadSubAlbumRequests();
        loadAdminDashboard();
    });
    window.addEventListener("admin-activity-refresh", loadRecentActivity);
    loadSubAlbumRequests();
    loadAdminDashboard();
}
