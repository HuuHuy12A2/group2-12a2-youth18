export function initGallery() {
    /*===== popup gallery =====*/
    const popup = document.getElementById("galleryPopup");
    const openButtons = document.querySelectorAll(".open-popup");
    const closeBtn = document.querySelector(".close-btn");
    const container = document.querySelector(".media-container");
    const totalCount = document.getElementById("totalCount");
    const filterContent = document.querySelector(".filter-content");
    const filterBox = document.querySelector(".filter");
    const toggleFilterBtn = document.querySelector(".toggle-filter");
    let mediaData = [];
    let filteredData = [];
    let activeTags = [];
    let activeSubAlbumTags = [];
    let currentPage = 0;
    let currentSubAlbumId = "";
    let scale = 1;
    let isDragging = false;
    let startX, startY;
    let currentX = 0;
    let currentY = 0;
    let activePointerId = null;
    let galleryOpener = null;
    let viewerOpener = null;
    const MIN_ZOOM = 1;
    const MAX_ZOOM = 5;
    let isAlbumTurning = false;
    let albumTurnTimeouts = [];
    let albumMediaLoadTimeouts = [];
    const albumTurnDuration = 820;
    const albumTurnSettleDelay = 180;
    const albumPrevButton = document.querySelector(".album-prev");
    const albumNextButton = document.querySelector(".album-next");
    const albumPageLabel = document.querySelector(".album-page-label");
    const albumPageInput = document.querySelector("#albumPageInput");
    const albumGoButton = document.querySelector(".album-go");

    /* ================= LOAD JSON ================= */
    async function loadMedia() {
        try {
            const res = await fetch("data/media.json");
            if (!res.ok) throw new Error(`Không thể tải album (${res.status}).`);
            const data = await res.json();
            if (!Array.isArray(data)) throw new Error("Dữ liệu album không đúng định dạng.");
            mediaData = data.map((m, i) => ({
                id: i,
                type: String(m.type || "").toLowerCase(),
                src: m.src,
                tags: Array.isArray(m.tags) ? m.tags : []
            }));
            window.__mediaAlbumData = mediaData;
            renderTags();
            applyFilter();
            window.dispatchEvent(new Event("media-ready"));
        } catch (error) {
            console.error("Không thể tải dữ liệu album:", error);
            container.innerHTML = "";
            const message = document.createElement("p");
            message.className = "media-empty";
            message.textContent = "Chưa thể mở album. Vui lòng tải lại trang để thử lại.";
            container.appendChild(message);
            totalCount.textContent = "Album tạm thời chưa khả dụng";
            albumPageLabel.textContent = "—";
            albumPrevButton.disabled = true;
            albumNextButton.disabled = true;
            albumGoButton.disabled = true;
        }
    }
    loadMedia();

    function isYouTubeUrl(src) {
        try {
            const url = new URL(src);
            return (
                url.hostname === "www.youtube.com" ||
                url.hostname === "youtube.com" ||
                url.hostname === "youtu.be" ||
                url.hostname === "m.youtube.com"
            );
        } catch { return false; }
    }

    function getYouTubeEmbedUrl(src) {
        try {
            const url = new URL(src);
            let videoId = "";
            if (url.hostname === "youtu.be") videoId = url.pathname.slice(1);
            else if (url.searchParams.has("v")) videoId = url.searchParams.get("v");
            else if (url.pathname.startsWith("/embed/")) videoId = url.pathname.split("/embed/")[1];
            else if (url.pathname.startsWith("/shorts/")) videoId = url.pathname.split("/shorts/")[1];
            if (!videoId) return null;
            videoId = videoId.split("?")[0].split("&")[0];
            return `https://www.youtube.com/embed/${videoId}`;
        } catch { return null; }
    }

    /* ================= TAG RENDER ================= */
    function renderTags() {
        const tagMap = {};
        const subAlbums = Array.isArray(window.__approvedSubAlbums) ? window.__approvedSubAlbums : [];
        const album = subAlbums.find(item => item.id === currentSubAlbumId);
        const sourceUrls = album
            ? new Set(Array.isArray(album.sourceUrls) ? album.sourceUrls : [])
            : null;
        const sourceMetadata = album?.sourceMetadata && typeof album.sourceMetadata === "object"
            ? album.sourceMetadata
            : {};
        mediaData.forEach(m => {
            if (sourceUrls && !sourceUrls.has(m.src)) return;
            const metadataTags = sourceMetadata[m.src]?.tags;
            const tags = Array.isArray(metadataTags) ? metadataTags : m.tags;
            (Array.isArray(tags) ? tags : []).forEach(t => {
                tagMap[t] = (tagMap[t] || 0) + 1;
            });
        });
        const sorted = Object.keys(tagMap).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        filterContent.querySelectorAll('.tag-btn:not([data-tag="all"])').forEach(button => button.remove());
        sorted.forEach(tag => {
            const btn = document.createElement("button");
            btn.className = "tag-btn";
            btn.dataset.tag = tag;
            btn.textContent = `${tag} (${tagMap[tag]})`;
            filterContent.appendChild(btn);
        });
    }

    /* ================= FILTER AND ================= */
    function applyFilter() {
        albumTurnTimeouts.forEach(clearTimeout);
        albumTurnTimeouts = [];
        isAlbumTurning = false;
        container.classList.remove("turning-next", "turning-prev");
        const subAlbums = Array.isArray(window.__approvedSubAlbums) ? window.__approvedSubAlbums : [];
        const album = subAlbums.find(item => item.id === currentSubAlbumId);
        const selectedTags = [...activeTags, ...activeSubAlbumTags];
        if (album) {
            const sourceUrls = new Set(Array.isArray(album.sourceUrls) ? album.sourceUrls : []);
            const sourceMetadata = album.sourceMetadata && typeof album.sourceMetadata === "object"
                ? album.sourceMetadata
                : {};
            filteredData = mediaData.filter(item => {
                if (!sourceUrls.has(item.src)) return false;
                const metadataTags = sourceMetadata[item.src]?.tags;
                const effectiveTags = Array.isArray(metadataTags) ? metadataTags : item.tags;
                return selectedTags.every(tag =>
                    Array.isArray(effectiveTags) && effectiveTags.includes(tag)
                );
            });
        } else if (selectedTags.length === 0) {
            filteredData = [...mediaData];
        } else {
            filteredData = mediaData.filter(item =>
                selectedTags.every(tag => Array.isArray(item.tags) && item.tags.includes(tag))
            );
        }
        currentPage = 0;
        renderAlbumPage();
    }

    /* ================= ALBUM PAGINATION ================= */
    function renderAlbumPage() {
        container.innerHTML = "";
        totalCount.textContent = `Trong album: ${filteredData.length} media`;
        const pageSize = getAlbumPageSize();
        const sideSize = pageSize / 2;
        const pageCount = Math.ceil(filteredData.length / pageSize);
        albumPageLabel.textContent = pageCount ? `Trang ${currentPage + 1} / ${pageCount}` : "Album trống";
        albumPageInput.value = pageCount ? String(currentPage + 1) : "0";
        albumPageInput.max = String(Math.max(1, pageCount));
        albumPrevButton.disabled = isAlbumTurning || currentPage <= 0;
        albumNextButton.disabled = isAlbumTurning || currentPage >= pageCount - 1;
        albumGoButton.disabled = isAlbumTurning || pageCount === 0;

        if (filteredData.length === 0) {
            const empty = document.createElement("p");
            empty.className = "media-empty";
            empty.textContent = "Chưa có khoảnh khắc nào trong mục này.";
            container.appendChild(empty);
            return;
        }

        container.append(
            createAlbumPage("left", currentPage * pageSize, sideSize),
            createAlbumPage("right", currentPage * pageSize + sideSize, sideSize)
        );
        if (popup.classList.contains("show")) scheduleAlbumMediaLoad();
    }

    function createAlbumPage(side, startIndex, count) {
        const page = document.createElement("div");
        page.className = `album-page album-page-${side}`;
        page.setAttribute("aria-label", side === "left" ? "Trang trái album" : "Trang phải album");

        filteredData.slice(startIndex, startIndex + count).forEach((media, offset) => {
            const index = startIndex + offset;
            let element;

            if (media.type === "image" && media.src) {
                element = document.createElement("img");
                element.dataset.deferredSrc = media.src;
                element.alt = `Khoảnh khắc ${index + 1}`;
                element.loading = "lazy";
                element.decoding = "async";
            } else if (media.type === "video" && media.src && isYouTubeUrl(media.src)) {
                const embedUrl = getYouTubeEmbedUrl(media.src);
                if (!embedUrl) return;
                element = document.createElement("iframe");
                element.dataset.deferredSrc = embedUrl;
                element.title = `Video kỷ niệm ${index + 1}`;
                element.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
                element.allowFullscreen = true;
                element.loading = "lazy";
            } else if (media.type === "video" && media.src) {
                element = document.createElement("video");
                element.dataset.deferredSrc = media.src;
                element.controls = true;
                element.preload = "metadata";
                element.playsInline = true;
                element.setAttribute("aria-label", `Video kỷ niệm ${index + 1}`);
            } else {
                console.warn("Bỏ qua media không hợp lệ tại index:", index, "| type:", media.type, "| src:", media.src);
                return;
            }

            const wrapper = document.createElement("div");
            wrapper.className = "media-item is-loading";
            wrapper.dataset.index = index;
            if (media.type === "image" || media.type === "video" && isYouTubeUrl(media.src)) {
                wrapper.setAttribute("role", "button");
                wrapper.tabIndex = 0;
                wrapper.setAttribute("aria-label", `Mở ${media.type === "image" ? "ảnh" : "video"} kỷ niệm ${index + 1}`);
            }
            wrapper.dataset.tilt = String((index % 5) - 2);
            wrapper.style.setProperty("--photo-tilt", `${((index % 5) - 2) * 0.45}deg`);
            wrapper.style.setProperty("--reveal-delay", `${offset * 38}ms`);
            wrapper.appendChild(element);
            page.appendChild(wrapper);
        });

        return page;
    }

    function changeAlbumPage(direction) {
        const pageSize = getAlbumPageSize();
        const nextPage = currentPage + direction;
        const pageCount = Math.ceil(filteredData.length / pageSize);
        if (isAlbumTurning || nextPage < 0 || nextPage >= pageCount) return;

        albumMediaLoadTimeouts.forEach(clearTimeout);
        albumMediaLoadTimeouts = [];
        isAlbumTurning = true;
        updateAlbumControls();

        const turningSide = direction > 0 ? "right" : "left";
        const revealedSide = direction > 0 ? "left" : "right";
        const currentPageElement = container.querySelector(`.album-page-${turningSide}`);
        const revealedPageElement = createAlbumPage(
            revealedSide,
            nextPage * pageSize + (revealedSide === "right" ? pageSize / 2 : 0),
            pageSize / 2
        );

        if (!currentPageElement || !revealedPageElement) {
            isAlbumTurning = false;
            updateAlbumControls();
            return;
        }

        const sheet = document.createElement("div");
        sheet.className = `album-turn-sheet ${direction > 0 ? "forward" : "backward"}`;
        sheet.setAttribute("aria-hidden", "true");
        const front = currentPageElement.cloneNode(true);
        const back = revealedPageElement;
        front.classList.add("album-face", "album-face-front");
        back.classList.add("album-face", "album-face-back");
        sheet.append(front, back);
        container.appendChild(sheet);
        currentPageElement.classList.add("album-page-covered");

        albumTurnTimeouts.forEach(clearTimeout);
        const transitionWait = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : albumTurnDuration;
        albumTurnTimeouts = [setTimeout(() => {
            currentPage = nextPage;
            isAlbumTurning = false;
            renderAlbumPage();
        }, transitionWait + albumTurnSettleDelay)];
    }

    function scheduleAlbumMediaLoad() {
        albumMediaLoadTimeouts.forEach(clearTimeout);
        albumMediaLoadTimeouts = [];
        const pendingItems = [...container.querySelectorAll(".media-item.is-loading")];
        if (pendingItems.length === 0) return;

        let cursor = 0;
        const batchSize = 3;
        const batchDelay = 90;
        const schedule = (callback, delay) => {
            albumMediaLoadTimeouts.push(setTimeout(callback, delay));
        };
        const loadBatch = () => {
            pendingItems.slice(cursor, cursor + batchSize).forEach(item => {
                if (!item.isConnected) return;
                const media = item.firstElementChild;
                const src = media.dataset.deferredSrc;
                if (!src) {
                    item.classList.remove("is-loading");
                    item.classList.add("is-ready");
                    return;
                }

                const reveal = () => {
                    item.classList.remove("is-loading");
                    item.classList.add("is-ready");
                };
                const fail = () => {
                    item.classList.remove("is-loading");
                    item.classList.add("is-ready", "is-error");
                };

                if (media instanceof HTMLImageElement) {
                    media.addEventListener("load", () => {
                        media.decode().then(reveal, reveal);
                    }, { once: true });
                    media.addEventListener("error", fail, { once: true });
                } else {
                    media.addEventListener(media instanceof HTMLVideoElement ? "loadedmetadata" : "load", reveal, { once: true });
                    media.addEventListener("error", fail, { once: true });
                }

                media.src = src;
                delete media.dataset.deferredSrc;
            });

            cursor += batchSize;
            if (cursor < pendingItems.length) schedule(loadBatch, batchDelay);
        };

        schedule(loadBatch, 120);
    }

    function getAlbumPageSize() {
        return window.matchMedia("(max-width: 700px)").matches ? 12 : 24;
    }

    function updateAlbumControls() {
        const pageCount = Math.ceil(filteredData.length / getAlbumPageSize());
        albumPageLabel.textContent = pageCount ? `Trang ${currentPage + 1} / ${pageCount}` : "Album trống";
        albumPageInput.value = pageCount ? String(currentPage + 1) : "0";
        albumPrevButton.disabled = isAlbumTurning || currentPage <= 0;
        albumNextButton.disabled = isAlbumTurning || currentPage >= pageCount - 1;
        albumGoButton.disabled = isAlbumTurning || pageCount === 0;
    }

    function goToAlbumPage() {
        const pageCount = Math.ceil(filteredData.length / getAlbumPageSize());
        const requestedPage = Number.parseInt(albumPageInput.value, 10);
        if (!Number.isInteger(requestedPage) || requestedPage < 1 || requestedPage > pageCount) {
            albumPageInput.setCustomValidity(`Nhập số trang từ 1 đến ${pageCount}.`);
            albumPageInput.reportValidity();
            albumPageInput.setCustomValidity("");
            albumPageInput.value = pageCount ? String(currentPage + 1) : "0";
            return;
        }

        albumPageInput.setCustomValidity("");
        if (requestedPage === currentPage + 1) return;
        const direction = requestedPage > currentPage + 1 ? 1 : -1;
        if (Math.abs(requestedPage - currentPage) === 1) {
            changeAlbumPage(direction);
            return;
        }
        currentPage = requestedPage - 1;
        renderAlbumPage();
    }

    albumPrevButton.addEventListener("click", () => changeAlbumPage(-1));
    albumNextButton.addEventListener("click", () => changeAlbumPage(1));
    albumGoButton.addEventListener("click", goToAlbumPage);
    albumPageInput.addEventListener("keydown", event => {
        if (event.key === "Enter") goToAlbumPage();
    });
    let albumResizeTimeout;
    window.addEventListener("resize", () => {
        clearTimeout(albumResizeTimeout);
        if (isAlbumTurning) {
            albumTurnTimeouts.forEach(clearTimeout);
            albumTurnTimeouts = [];
            isAlbumTurning = false;
        }
        albumResizeTimeout = setTimeout(() => {
            const pageCount = Math.ceil(filteredData.length / getAlbumPageSize());
            currentPage = Math.min(currentPage, Math.max(0, pageCount - 1));
            renderAlbumPage();
        }, 140);
    });

    /* ================= FILTER CLICK ================= */
    document.addEventListener("click", e => {
        if (e.target.classList.contains("tag-btn")) {
            const clickedBtn = e.target;
            const tag = clickedBtn.dataset.tag;
            const allBtns = document.querySelectorAll(".tag-btn");
            if (tag === "all") {
                activeTags = [];
                allBtns.forEach(btn => btn.classList.remove("active"));
                clickedBtn.classList.add("active");
            } else {
                document.querySelector('[data-tag="all"]').classList.remove("active");
                if (activeTags.includes(tag)) {
                    activeTags = activeTags.filter(t => t !== tag);
                    clickedBtn.classList.remove("active");
                } else {
                    activeTags.push(tag);
                    clickedBtn.classList.add("active");
                }
                if (activeTags.length === 0) document.querySelector('[data-tag="all"]').classList.add("active");
            }
            applyFilter();
        }
    });

    /* ================= MOBILE FILTER TOGGLE ================= */
    window.addEventListener("subalbumfilterchange", event => {
        const albumId = event.detail?.albumId || "";
        const subAlbumTags = Array.isArray(event.detail?.tags) ? event.detail.tags : [];
        currentSubAlbumId = albumId;
        activeSubAlbumTags = [...subAlbumTags];
        renderTags();
        const availableTags = new Set(
            [...filterContent.querySelectorAll(".tag-btn:not([data-tag='all'])")]
                .map(button => button.dataset.tag)
        );
        activeTags = activeTags.filter(tag => availableTags.has(tag));
        filterContent.querySelectorAll('.tag-btn:not([data-tag="all"])').forEach(button => {
            button.classList.toggle("active", activeTags.includes(button.dataset.tag));
        });
        const allButton = filterContent.querySelector('[data-tag="all"]');
        allButton?.classList.toggle("active", activeTags.length === 0);
        applyFilter();
    });

    toggleFilterBtn.onclick = () => {
        const isOpen = filterBox.classList.toggle("open");
        toggleFilterBtn.setAttribute("aria-expanded", String(isOpen));
    };

    /* ================= POPUP ================= */
    openButtons.forEach(openButton => {
        openButton.onclick = e => {
            e.preventDefault();
            galleryOpener = openButton;
            popup.classList.add("show");
            popup.setAttribute("aria-hidden", "false");
            document.body.classList.add("lock");
            setTimeout(() => {
                if (popup.classList.contains("show")) closeBtn.focus();
            }, 0);
            scheduleAlbumMediaLoad();
        };
    });

    function trapFocus(scope, event) {
        const focusable = [...scope.querySelectorAll(
            "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex='-1'])"
        )].filter(element => {
            const style = getComputedStyle(element);
            return style.visibility !== "hidden" && style.display !== "none" && element.getClientRects().length > 0;
        });
        if (focusable.length === 0) {
            event.preventDefault();
            scope.focus();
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
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            if (viewer.classList.contains("show")) closeViewer();
            else if (popup.classList.contains("show")) closePopup();
            return;
        }

        if (event.key === "Tab") {
            if (document.querySelector("#subAlbumMenu:not([hidden]), #subAlbumSourcePicker:not([hidden])")) return;
            if (viewer.classList.contains("show")) trapFocus(viewer, event);
            else if (popup.classList.contains("show")) trapFocus(popup, event);
            else return;
            if (viewer.classList.contains("show") || popup.classList.contains("show")) return;
        }

        if (!popup.classList.contains("show")) return;
        if (viewer.classList.contains("show")) {
            if (event.key === "ArrowRight") showNextViewerMedia();
            if (event.key === "ArrowLeft") showPreviousViewerMedia();
            return;
        }
        if (event.target instanceof HTMLElement && event.target.closest("button, input, textarea, select")) return;
        if (event.key === "ArrowRight") changeAlbumPage(1);
        if (event.key === "ArrowLeft") changeAlbumPage(-1);
    });

    function closeViewer() {
        viewer.classList.remove("show");
        viewer.setAttribute("aria-hidden", "true");
        popup.setAttribute("aria-modal", "true");
        stopVideos();
        resetZoom();
        if (viewerOpener?.isConnected) viewerOpener.focus();
        viewerOpener = null;
    }
    function closePopup() {
        closeViewer();
        popup.classList.remove("show");
        popup.setAttribute("aria-hidden", "true");
        document.body.classList.remove("lock");
        if (galleryOpener?.isConnected) galleryOpener.focus();
        galleryOpener = null;
    }

    closeBtn.onclick = closePopup;
    popup.addEventListener("click", (e) => { if (e.target === popup) closePopup(); });

    function stopVideos() { document.querySelectorAll("video").forEach(v => { v.pause(); v.currentTime = 0; }); }

    /* ================= VIEWER ================= */
    const viewer = document.querySelector(".viewer");
    const viewerContent = document.querySelector(".viewer-content");
    let currentIndex = 0;

    container.addEventListener("click", e => {
        if (e.target.closest("video")) return;
        const item = e.target.closest(".media-item");
        if (!item) return;
        currentIndex = Number(item.dataset.index);
        viewerOpener = item;
        openViewer(currentIndex);
    });

    container.addEventListener("keydown", event => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const item = event.target.closest('.media-item[role="button"]');
        if (!item) return;
        event.preventDefault();
        currentIndex = Number(item.dataset.index);
        viewerOpener = item;
        openViewer(currentIndex);
    });

    function openViewer(i) {
        viewer.classList.add("show");
        viewer.setAttribute("aria-hidden", "false");
        popup.setAttribute("aria-modal", "false");
        renderViewer(i);
        resetZoom();
        setTimeout(() => {
            if (viewer.classList.contains("show")) document.querySelector(".viewer-close").focus();
        }, 0);
    }

    function renderViewer(i) {
        viewerContent.innerHTML = "";
        if (i < 0 || i >= filteredData.length) return;
        document.querySelector(".prev").disabled = i <= 0;
        document.querySelector(".next").disabled = i >= filteredData.length - 1;
        const m = filteredData[i];
        if (!m || !m.src) return;

        let el;
        if (m.type === "image") {
            el = document.createElement("img");
            el.src = m.src;
        } else if (m.type === "video") {
            if (isYouTubeUrl(m.src)) {
                const embedUrl = getYouTubeEmbedUrl(m.src);
                if (!embedUrl) return;
                el = document.createElement("iframe");
                el.src = embedUrl;
                el.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
                el.allowFullscreen = true;
            } else {
                el = document.createElement("video");
                el.controls = true; el.autoplay = true;
                const source = document.createElement("source");
                source.src = m.src; source.type = "video/mp4";
                el.appendChild(source);
            }
        }
        if (el) { el.draggable = false; el.addEventListener("dragstart", e => e.preventDefault()); }
        viewerContent.appendChild(el);
    }

    /*=========zoom viewer==========*/
    viewer.addEventListener("wheel", e => {
        if (!viewerContent) return; e.preventDefault();
        const zoomSpeed = 0.1;
        if (e.deltaY < 0) scale += zoomSpeed; else scale -= zoomSpeed;
        scale = Math.max(1, Math.min(scale, MAX_ZOOM));
        viewerContent.classList.toggle("is-zoomed", scale > 1);
        viewerContent.style.transform = `translate(${currentX}px, ${currentY}px) scale(${scale})`;
    }, { passive: false });

    viewerContent.addEventListener("pointerdown", event => {
        if (scale <= 1 || event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        activePointerId = event.pointerId;
        isDragging = true;
        startX = event.clientX - currentX;
        startY = event.clientY - currentY;
        viewerContent.classList.add("is-dragging");
        viewerContent.setPointerCapture(event.pointerId);
    });
    viewerContent.addEventListener("pointermove", event => {
        if (!isDragging || event.pointerId !== activePointerId) return;
        currentX = event.clientX - startX;
        currentY = event.clientY - startY;
        viewerContent.style.transform = `translate(${currentX}px, ${currentY}px) scale(${scale})`;
    });
    function endPointerDrag(event) {
        if (event.pointerId !== activePointerId) return;
        activePointerId = null;
        isDragging = false;
        viewerContent.classList.remove("is-dragging");
    }
    viewerContent.addEventListener("pointerup", endPointerDrag);
    viewerContent.addEventListener("pointercancel", endPointerDrag);
    viewerContent.addEventListener("lostpointercapture", endPointerDrag);

    /*======== Double Click (PC) & Double Tap (Mobile) TOGGLE ZOOM ========*/

    // Hàm chung xử lý phóng to/thu nhỏ
    function toggleZoom() {
        const media = viewerContent;
        if (!media) return;
        media.style.transition = "transform 0.35s cubic-bezier(.22,.61,.36,1)";
        
        if (scale > 1) {
            // Nếu đang phóng to -> Thu nhỏ về gốc
            scale = 1; 
            currentX = 0; 
            currentY = 0;
            media.style.transform = "translate(0px, 0px) scale(1)";
            media.classList.remove("is-zoomed");
        } else {
            // Nếu đang ở gốc -> Phóng to lên 2.5 lần
            scale = 2.5; 
            currentX = 0; 
            currentY = 0;
            media.style.transform = `translate(0px, 0px) scale(${scale})`;
            media.classList.add("is-zoomed");
        }
        
        // Bỏ transition sau khi animation xong để không bị vướng khi kéo
        setTimeout(() => { media.style.transition = "none"; }, 350);
    }

    // 1. Lắng nghe cho Máy tính (PC)
    viewer.addEventListener("dblclick", toggleZoom);

    // 2. Lắng nghe cho Điện thoại (Mobile)
    let lastTapTime = 0;
    let viewerSwipeStartX = null;
    let viewerSwipeStartY = null;
    viewerContent.addEventListener("touchstart", event => {
        if (event.changedTouches.length !== 1) return;
        viewerSwipeStartX = event.changedTouches[0].clientX;
        viewerSwipeStartY = event.changedTouches[0].clientY;
    }, { passive: true });
    viewerContent.addEventListener('touchend', function(e) {
        if (e.changedTouches.length === 1 && viewerSwipeStartX !== null) {
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            const deltaX = endX - viewerSwipeStartX;
            const deltaY = endY - viewerSwipeStartY;
            viewerSwipeStartX = null;
            viewerSwipeStartY = null;

            if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25 && scale === 1) {
                if (deltaX < 0) showNextViewerMedia();
                else showPreviousViewerMedia();
                return;
            }
        }

        const currentTime = new Date().getTime();
        const tapLength = currentTime - lastTapTime;
        
        // Phát hiện bấm đúp (2 lần chạm cách nhau dưới 300ms)
        if (tapLength < 300 && tapLength > 0) {
            e.preventDefault(); // Ngăn zoom mặc định của trình duyệt
            toggleZoom();       // Gọi chung hàm xử lý
            lastTapTime = 0;    // Reset để không bị nhận nhầm bấm 3 lần
        } else {
            lastTapTime = currentTime; // Lưu thời gian của lần chạm đầu
        }
    });
    viewerContent.addEventListener("touchcancel", () => {
        viewerSwipeStartX = null;
        viewerSwipeStartY = null;
        lastTapTime = 0;
    });

    /*=========close viewer========*/
    document.querySelector(".viewer-close").onclick = closeViewer;
    viewer.addEventListener("click", (e) => { if (e.target === viewer) { closeViewer(); resetZoom(); } });
    function showNextViewerMedia() {
        if (currentIndex >= filteredData.length - 1) return;
        currentIndex++;
        renderViewer(currentIndex);
        resetZoom();
    }
    function showPreviousViewerMedia() {
        if (currentIndex <= 0) return;
        currentIndex--;
        renderViewer(currentIndex);
        resetZoom();
    }
    document.querySelector(".next").onclick = showNextViewerMedia;
    document.querySelector(".prev").onclick = showPreviousViewerMedia;

    /*========== reset zoom viewer =========*/
    function resetZoom() {
        scale = 1; currentX = 0; currentY = 0;
        isDragging = false;
        activePointerId = null;
        viewerContent.classList.remove("is-zoomed", "is-dragging");
        viewerContent.style.transform = "translate(0px, 0px) scale(1)";
        viewerContent.style.transformOrigin = "center center";
        viewerContent.style.cursor = "zoom-in";
    }

}
