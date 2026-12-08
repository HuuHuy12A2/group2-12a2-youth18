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
        let mediaItems = [];
        try {
            const mediaResponse = await fetch("data/media.json");
            if (mediaResponse.ok) {
                const mediaData = await mediaResponse.json();
                mediaItems = Array.isArray(mediaData) ? mediaData : [];
            }
        } catch {
            mediaItems = [];
        }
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
            const header = document.createElement("div");
            header.className = "subalbum-request-header";
            const title = document.createElement("strong");
            title.textContent = request.name;
            const description = document.createElement("p");
            description.textContent = request.description || "Không có mô tả.";
            const count = document.createElement("span");
            count.textContent = `${Array.isArray(request.sourceUrls) ? request.sourceUrls.length : 0} source được liên kết`;
            const toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "subalbum-expand-button";
            toggle.setAttribute("aria-expanded", "true");
            toggle.textContent = "Thu gọn";
            header.append(title, toggle);
            const sources = document.createElement("div");
            sources.className = "subalbum-request-sources";
            toggle.addEventListener("click", () => {
                const expanded = toggle.getAttribute("aria-expanded") === "true";
                toggle.setAttribute("aria-expanded", String(!expanded));
                toggle.textContent = expanded ? "Mở rộng" : "Thu gọn";
                sources.hidden = expanded;
                description.hidden = expanded;
                count.hidden = expanded;
                actions.hidden = expanded;
            });

            const sourceMetadata = request.sourceMetadata && typeof request.sourceMetadata === "object"
                ? request.sourceMetadata
                : {};
            const sourceUrls = Array.isArray(request.sourceUrls) ? request.sourceUrls : [];
            sourceUrls.forEach(sourceUrl => {
                const mediaItem = mediaItems.find(item => item.src === sourceUrl);
                const edited = sourceMetadata[sourceUrl] || {};
                const fallbackName = (() => {
                    try {
                        const urlName = decodeURIComponent(sourceUrl.split("/").pop() || "");
                        return urlName || "Media";
                    } catch {
                        return "Media";
                    }
                })();
                const name = edited.name || mediaItem?.name || fallbackName;
                const tags = Array.isArray(edited.tags)
                    ? edited.tags
                    : (Array.isArray(mediaItem?.tags) ? mediaItem.tags : []);

                const source = document.createElement("article");
                source.className = "subalbum-request-source";

                if (mediaItem?.type === "image" || /\.(jpg|jpeg|png|gif|webp)$/i.test(sourceUrl)) {
                    const image = document.createElement("img");
                    image.src = sourceUrl;
                    image.loading = "lazy";
                    image.alt = name;
                    source.appendChild(image);
                } else {
                    const video = document.createElement("video");
                    video.src = sourceUrl;
                    video.controls = true;
                    video.preload = "metadata";
                    source.appendChild(video);
                }

                const fields = document.createElement("div");
                fields.className = "subalbum-request-source-fields";
                const nameLabel = document.createElement("label");
                nameLabel.textContent = "Tên ảnh";
                const nameInput = document.createElement("input");
                nameInput.type = "text";
                nameInput.value = name;
                nameInput.maxLength = 120;
                nameLabel.appendChild(nameInput);

                const tagsLabel = document.createElement("label");
                tagsLabel.textContent = "Tag";
                const tagsInput = document.createElement("input");
                tagsInput.type = "text";
                tagsInput.value = tags.join(", ");
                tagsInput.placeholder = "Ngăn cách bằng dấu phẩy";
                tagsLabel.appendChild(tagsInput);
                fields.append(nameLabel, tagsLabel);

                const sourceActions = document.createElement("div");
                sourceActions.className = "subalbum-source-actions";
                const save = document.createElement("button");
                save.type = "button";
                save.textContent = "Lưu metadata";
                save.addEventListener("click", () => updatePendingSubAlbumSource(request.id, sourceUrl, {
                    name: nameInput.value,
                    tags: tagsInput.value.split(",").map(tag => tag.trim()).filter(Boolean),
                    action: "update"
                }, save));

                const remove = document.createElement("button");
                remove.type = "button";
                remove.textContent = "Gỡ khỏi yêu cầu";
                remove.addEventListener("click", async () => {
                    if (remove.disabled) return;
                    const confirmed = await window.showConfirm(
                        `Gỡ "${nameInput.value.trim() || name}" khỏi yêu cầu? File gốc sẽ không bị xóa.`,
                        "Gỡ media"
                    );
                    if (!confirmed) return;
                    remove.disabled = true;
                    remove.textContent = "Đang gỡ...";
                    await updatePendingSubAlbumSource(request.id, sourceUrl, {
                        action: "remove"
                    }, remove);
                });

                sourceActions.append(save, remove);
                source.append(fields, sourceActions);
                sources.appendChild(source);
            });
            const actions = document.createElement("div");
            actions.className = "subalbum-admin-actions";

            const approve = document.createElement("button");
            approve.type = "button";
            approve.textContent = "Duyệt";
            approve.addEventListener("click", () => decideSubAlbum(request.id, "approve", approve, reject));

            const reject = document.createElement("button");
            reject.type = "button";
            reject.textContent = "Từ chối";
            reject.addEventListener("click", () => decideSubAlbum(request.id, "reject", reject, approve));

            actions.append(approve, reject);
            item.append(header, description, count, sources, actions);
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

        let mediaItems = [];
        try {
            const mediaResponse = await fetch("data/media.json");
            if (mediaResponse.ok) {
                const mediaData = await mediaResponse.json();
                mediaItems = Array.isArray(mediaData) ? mediaData : [];
            }
        } catch {
            mediaItems = [];
        }

        albums.forEach(album => {
            const row = document.createElement("article");
            row.className = "approved-subalbum-card";
            const header = document.createElement("div");
            header.className = "approved-subalbum-header";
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
            const toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "subalbum-expand-button";
            toggle.setAttribute("aria-expanded", "true");
            toggle.textContent = "Thu gọn";
            header.append(name, toggle);

            const body = document.createElement("div");
            body.className = "approved-subalbum-body";
            const sources = document.createElement("div");
            sources.className = "approved-subalbum-sources";
            const sourceUrls = Array.isArray(album.sourceUrls) ? album.sourceUrls : [];
            const sourceMetadata = album.sourceMetadata && typeof album.sourceMetadata === "object"
                ? album.sourceMetadata
                : {};

            sourceUrls.forEach(sourceUrl => {
                const mediaItem = mediaItems.find(item => item.src === sourceUrl);
                const metadata = sourceMetadata[sourceUrl] || {};
                const source = document.createElement("article");
                source.className = "approved-subalbum-source";
                if (mediaItem?.type === "image" || /\.(jpg|jpeg|png|gif|webp)$/i.test(sourceUrl)) {
                    const image = document.createElement("img");
                    image.src = sourceUrl;
                    image.loading = "lazy";
                    image.alt = metadata.name || "Media trong album";
                    source.appendChild(image);
                } else {
                    const video = document.createElement("video");
                    video.src = sourceUrl;
                    video.controls = true;
                    video.preload = "metadata";
                    source.appendChild(video);
                }
                const sourceName = document.createElement("strong");
                sourceName.textContent = metadata.name || mediaItem?.name || "Media";
                const tags = Array.isArray(metadata.tags)
                    ? metadata.tags
                    : (Array.isArray(mediaItem?.tags) ? mediaItem.tags : []);
                const sourceTags = document.createElement("span");
                sourceTags.textContent = tags.length ? tags.join(", ") : "Không có tag";
                const remove = document.createElement("button");
                remove.type = "button";
                remove.textContent = "Gỡ khỏi album";
                remove.addEventListener("click", () => removeApprovedSubAlbumSource(album.id, sourceUrl, remove));
                source.append(sourceName, sourceTags, remove);
                sources.appendChild(source);
            });
            if (sourceUrls.length === 0) {
                const empty = document.createElement("p");
                empty.textContent = "Album con chưa có media.";
                sources.appendChild(empty);
            }

            const albumActions = document.createElement("div");
            albumActions.className = "approved-subalbum-actions";
            const deleteAlbum = document.createElement("button");
            deleteAlbum.type = "button";
            deleteAlbum.textContent = "Xóa album con";
            deleteAlbum.addEventListener("click", () => deleteApprovedSubAlbum(album.id, album.name, deleteAlbum));
            albumActions.appendChild(deleteAlbum);
            body.append(description, meta, sources, albumActions);

            toggle.addEventListener("click", () => {
                const expanded = toggle.getAttribute("aria-expanded") === "true";
                toggle.setAttribute("aria-expanded", String(!expanded));
                toggle.textContent = expanded ? "Mở rộng" : "Thu gọn";
                body.hidden = expanded;
            });

            row.append(header, body);
            list.appendChild(row);
        });
    } catch (error) {
        list.textContent = error.message;
    }
}

async function removeApprovedSubAlbumSource(albumId, sourceUrl, button) {
    const password = getAdminPassword();
    if (!password || button.disabled) return;
    const confirmed = await window.showConfirm(
        "Gỡ media khỏi album con này? File media gốc sẽ không bị xóa.",
        "Gỡ media"
    );
    if (!confirmed) return;
    button.disabled = true;
    button.textContent = "Đang gỡ...";
    try {
        const response = await fetch(`${WORKER_URL}/subalbums/approved/source/remove`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${password}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id: albumId, sourceUrl })
        });
        const data = await parseResponse(response);
        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Không thể gỡ media khỏi album con.");
        }
        window.showToast(data.message || "Đã gỡ media khỏi album con.", "success");
        await loadApprovedSubAlbums();
    } catch (error) {
        button.disabled = false;
        button.textContent = "Gỡ khỏi album";
        window.showToast(error.message, "error");
        const list = document.getElementById("approvedSubAlbumList");
        const message = document.createElement("p");
        message.textContent = error.message;
        list?.prepend(message);
    }
}

async function deleteApprovedSubAlbum(albumId, albumName, button) {
    const password = getAdminPassword();
    if (!password || button.disabled) return;
    const confirmed = await window.showConfirm(
        `Xóa album con "${albumName}"? File media gốc sẽ không bị xóa.`,
        "Xóa album con"
    );
    if (!confirmed) return;
    button.disabled = true;
    button.textContent = "Đang xóa...";
    try {
        const response = await fetch(`${WORKER_URL}/subalbums/delete`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${password}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id: albumId })
        });
        const data = await parseResponse(response);
        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Không thể xóa album con.");
        }
        window.showToast(data.message || "Đã xóa album con.", "success");
        if (data.activityWarning) window.showToast(data.activityWarning, "info");
        await loadApprovedSubAlbums();
        await loadRecentActivity();
    } catch (error) {
        button.disabled = false;
        button.textContent = "Xóa album con";
        window.showToast(error.message, "error");
        const list = document.getElementById("approvedSubAlbumList");
        const message = document.createElement("p");
        message.textContent = error.message;
        list?.prepend(message);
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
            "subalbum-rejected": "Admin từ chối album con",
            "subalbum-deleted": "Admin xóa album con"
        };
        activity.forEach(event => {
            const row = document.createElement("article");
            row.className = "admin-data-row admin-activity-row";
            row.dataset.activityId = event.id || "";
            const action = document.createElement("strong");
            action.textContent = labels[event.action] || "Hoạt động";
            const target = document.createElement("p");
            target.textContent = event.targetName || event.targetId || "Không rõ mục";
            const time = document.createElement("time");
            const date = new Date(event.createdAt);
            time.textContent = Number.isNaN(date.getTime()) ? "" : date.toLocaleString("vi-VN");
            row.append(action, target, time);
            row.addEventListener("contextmenu", eventObject => {
                if (!row.dataset.activityId) return;
                eventObject.preventDefault();
                openActivityContextMenu(eventObject, row.dataset.activityId);
            });
            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.className = "activity-delete-button";
            removeButton.textContent = "Xóa";
            removeButton.addEventListener("click", () => deleteActivityItem(row.dataset.activityId, removeButton));
            row.appendChild(removeButton);
            list.appendChild(row);
        });
    } catch (error) {
        list.textContent = error.message;
    }
}

let selectedActivityId = "";

function openActivityContextMenu(event, activityId) {
    const menu = document.getElementById("adminActivityContextMenu");
    if (!menu) return;
    selectedActivityId = activityId;
    menu.hidden = false;
    menu.style.left = `${Math.min(event.clientX, window.innerWidth - 180)}px`;
    menu.style.top = `${Math.min(event.clientY, window.innerHeight - 80)}px`;
}

async function deleteActivityItem(activityId, button) {
    if (!activityId || button?.disabled) return;
    const password = getAdminPassword();
    if (!password) return;
    const confirmed = await window.showConfirm("Xóa mục lịch sử hoạt động này?", "Xóa lịch sử");
    if (!confirmed) return;
    if (button) {
        button.disabled = true;
        button.textContent = "Đang xóa...";
    }
    try {
        const response = await fetch(`${WORKER_URL}/activity/delete`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${password}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id: activityId })
        });
        const data = await parseResponse(response);
        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Không thể xóa lịch sử hoạt động.");
        }
        window.showToast(data.message || "Đã xóa mục lịch sử.", "success");
        await loadRecentActivity();
    } catch (error) {
        if (button) {
            button.disabled = false;
            button.textContent = "Xóa";
        }
        window.showToast(error.message, "error");
    }
}

async function clearActivityHistory(button) {
    const password = getAdminPassword();
    if (!password || button?.disabled) return;
    const confirmed = await window.showConfirm(
        "Xóa toàn bộ lịch sử hoạt động trong data/activity.json?",
        "Xóa toàn bộ lịch sử"
    );
    if (!confirmed) return;
    if (button) {
        button.disabled = true;
        button.textContent = "Đang xóa...";
    }
    try {
        const response = await fetch(`${WORKER_URL}/activity/delete`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${password}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ deleteAll: true })
        });
        const data = await parseResponse(response);
        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Không thể xóa lịch sử hoạt động.");
        }
        window.showToast(data.message || "Đã xóa toàn bộ lịch sử.", "success");
        await loadRecentActivity();
    } catch (error) {
        window.showToast(error.message, "error");
    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Xóa hết";
        }
    }
}

async function updatePendingSubAlbumSource(requestId, sourceUrl, payload, button) {
    const password = getAdminPassword();
    if (!password || button?.disabled) return;
    if (button) {
        button.disabled = true;
    }
    try {
        const response = await fetch(`${WORKER_URL}/subalbums/pending/update`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${password}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                id: requestId,
                sourceUrl,
                ...payload
            })
        });
        const data = await parseResponse(response);
        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Không thể cập nhật yêu cầu album con.");
        }
        window.showToast(data.message || "Đã cập nhật yêu cầu album con.", "success");
        await loadSubAlbumRequests();
    } catch (error) {
        const list = document.getElementById("subAlbumRequestList");
        const message = document.createElement("p");
        message.textContent = error.message;
        list?.prepend(message);
        window.showToast(error.message, "error");
        if (button) {
            button.disabled = false;
            button.textContent = payload.action === "remove" ? "Gỡ khỏi yêu cầu" : "Lưu metadata";
        }
    }
}

async function decideSubAlbum(id, action, triggerButton, otherButton) {
    const password = getAdminPassword();
    if (!password) return;
    const label = action === "approve" ? "Duyệt" : "Từ chối";
    const confirmed = await window.showConfirm(
        `${label} yêu cầu album con này?`,
        action === "approve" ? "Duyệt album con" : "Từ chối album con"
    );
    if (!confirmed) return;
    triggerButton.disabled = true;
    otherButton.disabled = true;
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
        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Không thể xử lý album con.");
        }
        window.showToast(
            data.message || (action === "approve" ? "Đã duyệt album con." : "Đã từ chối album con."),
            "success"
        );
        if (data.activityWarning) window.showToast(data.activityWarning, "info");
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
        window.showToast(error.message, "error");
        triggerButton.disabled = false;
        otherButton.disabled = false;
        if (!list) return;
        const message = document.createElement("p");
        message.textContent = error.message;
        list.prepend(message);
    }
}

export function initAdminDashboard() {
    const subAlbumRefresh = document.getElementById("refreshSubAlbumsAdmin");
    subAlbumRefresh?.addEventListener("click", loadSubAlbumRequests);
    document.getElementById("refreshApprovedSubAlbums")?.addEventListener("click", loadApprovedSubAlbums);
    document.getElementById("refreshAdminActivity")?.addEventListener("click", loadRecentActivity);
    document.getElementById("toggleAdminActivity")?.addEventListener("click", event => {
        const button = event.currentTarget;
        const expanded = button.getAttribute("aria-expanded") === "true";
        button.setAttribute("aria-expanded", String(!expanded));
        button.textContent = expanded ? "Mở rộng" : "Thu gọn";
        document.getElementById("adminActivityList").hidden = expanded;
    });
    document.getElementById("clearAdminActivity")?.addEventListener("click", event => {
        clearActivityHistory(event.currentTarget);
    });
    document.getElementById("deleteAdminActivityItem")?.addEventListener("click", () => {
        document.getElementById("adminActivityContextMenu").hidden = true;
        if (selectedActivityId) deleteActivityItem(selectedActivityId);
    });
    document.addEventListener("click", event => {
        const menu = document.getElementById("adminActivityContextMenu");
        if (menu && !menu.hidden && !menu.contains(event.target)) menu.hidden = true;
    });
    window.addEventListener("admin-auth-ready", () => {
        loadSubAlbumRequests();
        loadAdminDashboard();
    });
    window.addEventListener("admin-activity-refresh", loadRecentActivity);
    loadSubAlbumRequests();
    loadAdminDashboard();
}
