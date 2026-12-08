const WORKER_URL = "https://media-upload-api.contactwithus12a2.workers.dev";

let approvedSubAlbums = [];
let selectedSourceUrls = new Set();
let activeSourceFilterTags = new Set();
let subAlbumFilters = new Map();

export function initSubAlbums(mediaDataProvider) {
    const tools = document.querySelector(".subalbum-tools");
    const nameInput = document.getElementById("subAlbumName");
    const descriptionInput = document.getElementById("subAlbumDescription");
    const createButton = document.getElementById("createSubAlbum");
    const sourceButton = document.getElementById("selectSubAlbumSources");
    const status = document.getElementById("subAlbumStatus");
    const picker = document.getElementById("subAlbumSourcePicker");
    const grid = document.getElementById("subAlbumSourceGrid");
    const targetSelect = document.getElementById("subAlbumTarget");
    const selectedCount = document.getElementById("subAlbumSelectedCount");
    const browseSelect = document.getElementById("subAlbumBrowseSelect");
    const subAlbumFilterTags = document.getElementById("subAlbumFilterTags");
    const menu = document.getElementById("subAlbumMenu");
    const menuTrigger = document.getElementById("openSubAlbumMenu");
    const menuClose = document.getElementById("closeSubAlbumMenu");
    const viewTab = document.getElementById("subAlbumViewTab");
    const createTab = document.getElementById("subAlbumCreateTab");
    const linkTab = document.getElementById("subAlbumLinkTab");
    const viewPanel = document.getElementById("subAlbumViewPanel");
    const createPanel = document.getElementById("subAlbumCreatePanel");
    const linkPanel = document.getElementById("subAlbumLinkPanel");
    const linkTarget = document.getElementById("subAlbumLinkTarget");
    const openLinkPicker = document.getElementById("openSubAlbumLinkPicker");
    const uploadToSelectedButton = document.getElementById("uploadToSelectedSubAlbum");
    const uploadNewButton = document.getElementById("uploadSubAlbumMedia");
    const uploadSelect = document.getElementById("uploadSubAlbumIds");

    if (!tools || !nameInput || !createButton || !sourceButton || !picker || !menu || !menuTrigger) return;

    function setMenuPanel(activePanel) {
        const viewing = activePanel === "view";
        const creating = activePanel === "create";
        viewPanel.hidden = !viewing;
        createPanel.hidden = !creating;
        linkPanel.hidden = activePanel !== "link";
        viewTab.classList.toggle("active", viewing);
        viewTab.setAttribute("aria-pressed", String(viewing));
        createTab.classList.toggle("active", creating);
        createTab.setAttribute("aria-pressed", String(creating));
        linkTab.classList.toggle("active", activePanel === "link");
        linkTab.setAttribute("aria-pressed", String(activePanel === "link"));
    }

    function openMenu() {
        setMenuPanel("view");
        menu.hidden = false;
        document.body.classList.add("subalbum-menu-lock");
        browseSelect.focus();
    }

    function closeMenu() {
        if (menu.hidden) return;
        menu.hidden = true;
        document.body.classList.remove("subalbum-menu-lock");
        menuTrigger.focus();
    }

    function setUploadTarget(albumId = "") {
        if (!uploadSelect) return;
        [...uploadSelect.options].forEach(option => {
            option.selected = Boolean(albumId) && option.value === albumId;
        });
    }

    function openUploadArea(albumId = "") {
        setUploadTarget(albumId);
        closeMenu();
        document.querySelector("#galleryPopup .close-btn")?.click();
        document.getElementById("contributeSection")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    menuTrigger.addEventListener("click", openMenu);
    menuClose.addEventListener("click", closeMenu);
    menu.addEventListener("click", event => {
        if (event.target === menu) closeMenu();
    });
    viewTab.addEventListener("click", () => setMenuPanel("view"));
    createTab.addEventListener("click", () => {
        setMenuPanel("create");
        nameInput.focus();
    });
    linkTab.addEventListener("click", () => setMenuPanel("link"));
    linkTarget.addEventListener("change", () => {
        openLinkPicker.disabled = !linkTarget.value;
    });
    openLinkPicker.addEventListener("click", () => {
        if (!linkTarget.value) return;
        targetSelect.value = linkTarget.value;
        renderSourceGrid();
        picker.hidden = false;
        document.body.classList.add("subalbum-picker-lock");
        document.getElementById("closeSubAlbumPicker").focus();
    });
    document.getElementById("viewSelectedSubAlbum").addEventListener("click", closeMenu);
    uploadToSelectedButton.addEventListener("click", () => {
        if (!browseSelect.value) return;
        openUploadArea(browseSelect.value);
    });
    uploadNewButton.addEventListener("click", () => openUploadArea());

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            if (!picker.hidden || !menu.hidden) {
                event.preventDefault();
                event.stopImmediatePropagation();
                if (!picker.hidden) closePicker();
                else closeMenu();
            }
            return;
        }

        if (event.key !== "Tab" || (picker.hidden && menu.hidden)) return;
        const scope = picker.hidden ? menu : picker;
        const focusable = [...scope.querySelectorAll(
            "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex='-1'])"
        )].filter(element => !element.closest("[hidden]") && element.getClientRects().length > 0);
        if (!focusable.length) {
            event.preventDefault();
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !scope.contains(document.activeElement))) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !scope.contains(document.activeElement))) {
            event.preventDefault();
            first.focus();
        }
    }, true);

    async function loadSubAlbums() {
        try {
            const response = await fetch(`${WORKER_URL}/subalbums`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Không thể tải album con.");
            approvedSubAlbums = Array.isArray(data.subalbums) ? data.subalbums : [];
            window.__approvedSubAlbums = approvedSubAlbums;
            if (uploadSelect) {
                uploadSelect.innerHTML = "";
                approvedSubAlbums.forEach(album => {
                    const option = document.createElement("option");
                    option.value = album.id;
                    option.textContent = album.name;
                    uploadSelect.appendChild(option);
                });
            }
            targetSelect.innerHTML = '<option value="">Album mới (đặt tên trong mục Tạo album mới)</option>';
            linkTarget.innerHTML = '<option value="">Chọn album con</option>';
            browseSelect.innerHTML = '<option value="">Album gốc 12A2</option>';
            approvedSubAlbums.forEach(album => {
                const option = document.createElement("option");
                option.value = album.id;
                option.textContent = album.name;
                targetSelect.appendChild(option);

                const linkOption = document.createElement("option");
                linkOption.value = album.id;
                linkOption.textContent = album.name;
                linkTarget.appendChild(linkOption);

                const browseOption = document.createElement("option");
                browseOption.value = album.id;
                browseOption.textContent = album.name;
                browseSelect.appendChild(browseOption);
            });
            notifyAlbumFilterChange();
            updateUploadButton();
        } catch (error) {
            status.textContent = error.message;
            status.className = "subalbum-status error";
        }
    }

    function updateUploadButton() {
        uploadToSelectedButton.disabled = !browseSelect.value;
    }

    function setStatus(message, type = "") {
        status.textContent = message;
        status.className = `subalbum-status ${type}`.trim();
    }

    function renderSubAlbumFilterTags(album) {
        subAlbumFilterTags.innerHTML = "";
        const media = typeof mediaDataProvider === "function" ? mediaDataProvider() : [];
        const sourceUrls = new Set(Array.isArray(album?.sourceUrls) ? album.sourceUrls : []);
        const sourceMetadata = album?.sourceMetadata && typeof album.sourceMetadata === "object"
            ? album.sourceMetadata
            : {};
        const base = album
            ? media.filter(item => sourceUrls.has(item.src))
            : media;
        const tagCounts = new Map();
        base.forEach(item => {
            const metadataTags = sourceMetadata[item.src]?.tags;
            const tags = Array.isArray(metadataTags) ? metadataTags : item.tags;
            [...new Set(Array.isArray(tags) ? tags : [])].forEach(tag => {
                tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
            });
        });
        const tags = [...tagCounts.keys()]
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        const albumId = browseSelect.value;
        const selected = new Set(
            (subAlbumFilters.get(albumId) || []).filter(tag => tags.includes(tag))
        );
        subAlbumFilters.set(albumId, [...selected]);

        tags.forEach(tag => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "subalbum-filter-tag";
            button.classList.toggle("active", selected.has(tag));
            button.dataset.tag = tag;
            button.textContent = `${tag} (${tagCounts.get(tag) || 0})`;
            button.addEventListener("click", () => {
                if (selected.has(tag)) selected.delete(tag);
                else selected.add(tag);
                button.classList.toggle("active", selected.has(tag));
                subAlbumFilters.set(albumId, [...selected]);
                window.dispatchEvent(new CustomEvent("subalbumfilterchange", {
                    detail: {
                        albumId,
                        tags: [...selected]
                    }
                }));
            });
            subAlbumFilterTags.appendChild(button);
        });
        return [...selected];
    }

    function notifyAlbumFilterChange() {
        const albumId = browseSelect.value;
        const album = approvedSubAlbums.find(item => item.id === albumId);
        const tags = renderSubAlbumFilterTags(album);
        window.dispatchEvent(new CustomEvent("subalbumfilterchange", {
            detail: { albumId, tags }
        }));
    }

    browseSelect.addEventListener("change", () => {
        notifyAlbumFilterChange();
        updateUploadButton();
    });
    window.addEventListener("media-ready", notifyAlbumFilterChange);

    async function createSubAlbum(sourceUrls = []) {
        const name = nameInput.value.trim();
        const description = descriptionInput.value.trim();
        if (name.length < 2) {
            setStatus("Nhập tên album con trước khi gửi duyệt.", "error");
            nameInput.focus();
            return null;
        }
        const normalizedName = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi");
        const duplicate = approvedSubAlbums.find(album =>
            String(album.name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi") === normalizedName
        );
        if (duplicate) {
            setStatus(`Tên album "${duplicate.name}" đã tồn tại. Vui lòng chọn tên khác.`, "error");
            nameInput.focus();
            return null;
        }

        const response = await fetch(`${WORKER_URL}/subalbums`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, description, sourceUrls })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Không thể tạo album con.");
        setStatus(
            [data.message || "Đã gửi yêu cầu tạo album con.", data.activityWarning].filter(Boolean).join(" "),
            data.activityWarning ? "warning" : "success"
        );
        return data.subalbum;
    }

    createButton.addEventListener("click", async () => {
        try {
            await createSubAlbum();
        } catch (error) {
            setStatus(error.message, "error");
        }
    });

    sourceButton.addEventListener("click", () => {
        renderSourceGrid();
        picker.hidden = false;
        document.body.classList.add("subalbum-picker-lock");
        document.getElementById("closeSubAlbumPicker").focus();
    });

    function renderSourceGrid() {
        const media = typeof mediaDataProvider === "function" ? mediaDataProvider() : [];
        grid.innerHTML = "";
        selectedSourceUrls.clear();
        updateSelectedCount();
        activeSourceFilterTags.clear();

        const pickerTags = document.getElementById("subAlbumPickerFilterTags");
        pickerTags.innerHTML = "";
        const allTags = [...new Set(media.flatMap(item => Array.isArray(item.tags) ? item.tags : []))]
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        allTags.forEach(tag => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "subalbum-filter-tag";
            button.dataset.tag = tag;
            button.textContent = tag;
            button.addEventListener("click", () => {
                button.classList.toggle("active");
                if (activeSourceFilterTags.has(tag)) activeSourceFilterTags.delete(tag);
                else activeSourceFilterTags.add(tag);
                renderFilteredSourceGrid();
            });
            pickerTags.appendChild(button);
        });

        renderFilteredSourceGrid();
    }

    function renderFilteredSourceGrid() {
        const media = typeof mediaDataProvider === "function" ? mediaDataProvider() : [];
        grid.innerHTML = "";
        const targetId = targetSelect.value;
        const targetAlbum = approvedSubAlbums.find(album => album.id === targetId);
        const existingUrls = new Set(Array.isArray(targetAlbum?.sourceUrls) ? targetAlbum.sourceUrls : []);
        const filtered = media.filter(item =>
            (item.type === "image" || item.type === "video") &&
            (!targetId || !existingUrls.has(item.src)) &&
            [...activeSourceFilterTags].every(tag => Array.isArray(item.tags) && item.tags.includes(tag))
        );

        filtered.forEach((item, index) => {
            if (!item.src) return;
            const label = document.createElement("label");
            label.className = "subalbum-source-item";

            if (item.type === "image") {
                const image = document.createElement("img");
                image.src = item.src;
                image.loading = "lazy";
                image.decoding = "async";
                image.alt = `Media gốc ${index + 1}`;
                label.appendChild(image);
            } else {
                const videoLabel = document.createElement("span");
                videoLabel.className = "subalbum-video-placeholder";
                videoLabel.textContent = "VIDEO";
                label.appendChild(videoLabel);
            }

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = item.src;
            checkbox.checked = selectedSourceUrls.has(item.src);
            if (checkbox.checked) label.classList.add("selected");
            checkbox.addEventListener("change", () => {
                if (checkbox.checked) selectedSourceUrls.add(item.src);
                else selectedSourceUrls.delete(item.src);
                label.classList.toggle("selected", checkbox.checked);
                updateSelectedCount();
            });
            label.appendChild(checkbox);
            grid.appendChild(label);
        });
    }

    function updateSelectedCount() {
        selectedCount.textContent = `${selectedSourceUrls.size} media đã chọn`;
    }

    function closePicker() {
        picker.hidden = true;
        document.body.classList.remove("subalbum-picker-lock");
        if (!menu.hidden) {
            if (linkPanel && !linkPanel.hidden) openLinkPicker.focus();
            else sourceButton.focus();
        }
    }

    document.getElementById("closeSubAlbumPicker").addEventListener("click", closePicker);
    document.getElementById("cancelSubAlbumSources").addEventListener("click", closePicker);
    picker.addEventListener("click", event => {
        if (event.target !== picker) return;
        closePicker();
        closeMenu();
    });
    document.getElementById("clearSubAlbumSources").addEventListener("click", () => {
        selectedSourceUrls.clear();
        grid.querySelectorAll("input[type='checkbox']").forEach(input => {
            input.checked = false;
            input.closest(".subalbum-source-item")?.classList.remove("selected");
        });
        updateSelectedCount();
    });

    document.getElementById("confirmSubAlbumSources").addEventListener("click", async () => {
        if (selectedSourceUrls.size === 0) {
            setStatus("Chọn ít nhất một media gốc.", "error");
            closePicker();
            return;
        }

        const sourceUrls = [...selectedSourceUrls];
        const targetId = targetSelect.value;
        try {
            if (targetId) {
                const album = approvedSubAlbums.find(item => item.id === targetId);
                if (!album) throw new Error("Không tìm thấy album con đã chọn.");
                const existingUrls = new Set(Array.isArray(album.sourceUrls) ? album.sourceUrls : []);
                const newUrls = sourceUrls.filter(src => !existingUrls.has(src));
                if (newUrls.length === 0) {
                    setStatus("Các media đã được liên kết vào album này. Chọn media khác.", "error");
                    closePicker();
                    return;
                }

                const response = await fetch(`${WORKER_URL}/subalbums`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: `${album.name} (liên kết thêm)`,
                        description: "Yêu cầu liên kết media gốc vào album con đã duyệt.",
                        sourceUrls: newUrls,
                        replaceAlbumId: targetId
                    })
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || "Không thể gửi liên kết.");
                setStatus(
                    ["Đã gửi yêu cầu liên kết source. Chờ admin duyệt.", data.activityWarning].filter(Boolean).join(" "),
                    data.activityWarning ? "warning" : "success"
                );
            } else {
                await createSubAlbum(sourceUrls);
            }
        } catch (error) {
            setStatus(error.message, "error");
        } finally {
            closePicker();
        }
    });

    loadSubAlbums();
}
