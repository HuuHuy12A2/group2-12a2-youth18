export function initUpload(tagEngine) {
    const uploadArea = document.getElementById("uploadArea");
    const fileInput = document.getElementById("fileInput");
    const fileList = document.getElementById("fileList");
    let selectedFiles = [];
    const submitButton = document.getElementById("submitButton");
    const submitStatus = document.getElementById("submitStatus");
    const WORKER_URL = "https://media-upload-api.contactwithus12a2.workers.dev";

    // Popup chỉnh sửa file đã chọn.
    const editModal = document.getElementById("editModal");
    const imageToEdit = document.getElementById("imageToEdit");
    const aspectRatioSelect = document.getElementById("aspectRatioSelect");
    const qualityRange = document.getElementById("qualityRange");
    const qualityValue = document.getElementById("qualityValue");
    const estimatedSize = document.getElementById("estimatedSize");
    const closeModalBtn = document.getElementById("closeModalBtn");
    const cancelEditBtn = document.getElementById("cancelEditBtn");
    const applyEditBtn = document.getElementById("applyEditBtn");
    let cropper = null;
    let currentEditingId = null;
    let editModalOpener = null;

    init();

    async function init() {
        await tagEngine.init();
        renderFiles();
        setupModalEvents();
    }

    fileInput.addEventListener("change", event => {
        addFiles(event.target.files);
        fileInput.value = "";
    });

    uploadArea.addEventListener("dragover", event => {
        event.preventDefault();
        uploadArea.classList.add("dragover");
    });
    uploadArea.addEventListener("dragleave", () => {
        uploadArea.classList.remove("dragover");
    });
    uploadArea.addEventListener("drop", event => {
        event.preventDefault();
        uploadArea.classList.remove("dragover");
        addFiles(event.dataTransfer.files);
    });

    submitButton.addEventListener("click", submitFiles);

    function addFiles(files) {
        [...files].forEach(file => {
            if (!isSupportedFile(file)) return;
            const fileData = createFileData(file);
            selectedFiles.push(fileData);
        });
        renderFiles();
    }

    function isSupportedFile(file) {
        return file.type.startsWith("image/") || file.type.startsWith("video/");
    }

    function createFileData(file) {
        const type = file.type.startsWith("image/") ? "image" : "video";
        const extension = getExtension(file.name);
        const baseName = getBaseName(file.name);
        const analysis = tagEngine.analyzeFileName(file.name); 
        
        return {
            id: crypto.randomUUID(),
            file, 
            type,
            extension,
            name: file.name,
            baseName,
            analysis,
            previewUrl: URL.createObjectURL(file),
            size: file.size,
            isEdited: false
        };
    }

    function getExtension(fileName) {
        const lastDot = fileName.lastIndexOf(".");
        return lastDot === -1 ? "" : fileName.slice(lastDot + 1).toLowerCase();
    }

    function getBaseName(fileName) {
        const lastDot = fileName.lastIndexOf(".");
        return lastDot === -1 ? fileName : fileName.slice(0, lastDot);
    }

    function removeExtension(fileName, extension) {
        const suffix = `.${extension}`;
        if (fileName.toLowerCase().endsWith(suffix.toLowerCase())) {
            return fileName.slice(0, -suffix.length);
        }
        return fileName.replace(/\.[^/.]+$/, "");
    }

    function renderFiles() {
        fileList.innerHTML = "";
        if (selectedFiles.length === 0) {
            fileList.innerHTML = `<div class="empty-state">Chưa có file nào được chọn.</div>`;
            return;
        }
        selectedFiles.forEach(fileData => {
            fileList.appendChild(createFileElement(fileData));
        });
    }

    function createFileElement(fileData) {
        const item = document.createElement("article");
        item.className = "file-item";
        item.dataset.id = fileData.id;

        const preview = createPreview(fileData);
        const info = document.createElement("div");
        info.className = "file-info";

        const typeLabel = document.createElement("span");
        typeLabel.className = "file-type";
        typeLabel.textContent = fileData.type;

        const nameLabel = document.createElement("label");
        nameLabel.className = "file-name-label";
        nameLabel.textContent = "Tên file";

        const nameRow = document.createElement("div");
        nameRow.className = "file-name-row";
        const nameInput = document.createElement("input");
        nameInput.className = "file-name-input";
        nameInput.type = "text";
        nameInput.value = fileData.baseName;
        nameInput.addEventListener("input", () => updateFileName(fileData.id, nameInput.value));
        
        const extension = document.createElement("span");
        extension.className = "file-extension";
        extension.textContent = `.${fileData.extension}`;
        nameRow.append(nameInput, extension);

        const fileSize = document.createElement("div");
        fileSize.className = "file-size";
        fileSize.textContent = `Kích thước: ${formatFileSize(fileData.size)}`;
        if (fileData.isEdited) {
            const editedTag = document.createElement("span");
            editedTag.textContent = " (Đã chỉnh sửa)";
            editedTag.style.color = "green";
            fileSize.appendChild(editedTag);
        }

        // Khôi phục phần hiển thị Tag nhận diện
        const keywordTitle = document.createElement("div");
        keywordTitle.className = "keyword-title";
        keywordTitle.textContent = "Tag nhận diện";

        const keywordList = document.createElement("div");
        keywordList.className = "keyword-list";
        renderAnalysis(keywordList, fileData.analysis);

        const actions = document.createElement("div");
        actions.className = "file-actions";

        if (fileData.type === "image") {
            const editButton = document.createElement("button");
            editButton.className = "edit-button";
            editButton.type = "button";
            editButton.textContent = "Chỉnh sửa";
            editButton.addEventListener("click", () => openEditModal(fileData.id));
            actions.appendChild(editButton);
        }

        const removeButton = document.createElement("button");
        removeButton.className = "remove-button";
        removeButton.type = "button";
        removeButton.textContent = "Xóa";
        removeButton.addEventListener("click", () => removeFile(fileData.id));
        actions.appendChild(removeButton);

        // Thêm keywordTitle và keywordList vào info
        info.append(typeLabel, nameLabel, nameRow, fileSize, keywordTitle, keywordList, actions);
        item.append(preview, info);

        return item;
    }

    // Khôi phục hàm renderAnalysis cũ của bạn
    function renderAnalysis(container, analysis) {
        container.innerHTML = "";
        if (analysis.length === 0) {
            const empty = document.createElement("span");
            empty.className = "keyword";
            empty.textContent = "Không có keyword";
            container.appendChild(empty);
            return;
        }
        analysis.forEach(item => {
            const element = document.createElement("div");
            element.className = `tag-analysis tag-${item.status}`;
            const keyword = document.createElement("span");
            keyword.className = "tag-keyword";
            keyword.textContent = item.keyword;
            element.appendChild(keyword);
            if (item.status === "matched") {
                const arrow = document.createElement("span");
                arrow.textContent = "→";
                const tag = document.createElement("strong");
                tag.textContent = item.tag;
                element.append(arrow, tag);
            }
            if (item.status === "suggestion") {
                const label = document.createElement("span");
                label.textContent = "Có thể là:";
                element.appendChild(label);
                item.suggestions.forEach(suggestion => {
                    const suggestionElement = document.createElement("span");
                    suggestionElement.className = "tag-suggestion";
                    suggestionElement.textContent = suggestion.name;
                    element.appendChild(suggestionElement);
                });
            }
            if (item.status === "new") {
                const label = document.createElement("span");
                label.textContent = "Tag mới:";
                const newTag = document.createElement("strong");
                newTag.textContent = item.tag;
                element.append(label, newTag);
            }
            container.appendChild(element);
        });
    }

    function createPreview(fileData) {
        const preview = document.createElement("div");
        preview.className = "preview";
        if (fileData.type === "image") {
            const image = document.createElement("img");
            image.src = fileData.previewUrl;
            image.alt = fileData.name;
            preview.appendChild(image);
            return preview;
        }
        const video = document.createElement("video");
        video.src = fileData.previewUrl;
        video.controls = true;
        video.preload = "metadata";
        preview.appendChild(video);
        return preview;
    }

    function formatFileSize(bytes) {
        if (!Number.isFinite(bytes) || bytes < 0) return "Không xác định";
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    }

    function updateFileName(id, newName) {
        const fileData = selectedFiles.find(item => item.id === id);
        if (!fileData) return;
        const cleanName = removeExtension(newName, fileData.extension);
        fileData.baseName = cleanName;
        fileData.name = `${cleanName}.${fileData.extension}`;
        
        // Cập nhật lại phân tích tag mỗi khi đổi tên
        fileData.analysis = tagEngine.analyzeFileName(fileData.name);
        
        const item = document.querySelector(`[data-id="${id}"]`);
        if (!item) return;
        const keywordList = item.querySelector(".keyword-list");
        renderAnalysis(keywordList, fileData.analysis);
    }

    function removeFile(id) {
        const fileData = selectedFiles.find(item => item.id === id);
        if (fileData) URL.revokeObjectURL(fileData.previewUrl);
        selectedFiles = selectedFiles.filter(item => item.id !== id);
        renderFiles();
    }

    // ==========================================
    // LOGIC CHỈNH SỬA ẢNH (CROP & COMPRESS)
    // ==========================================

    function setupModalEvents() {
        closeModalBtn.addEventListener("click", closeEditModal);
        cancelEditBtn.addEventListener("click", closeEditModal);
        document.addEventListener("keydown", event => {
            if (editModal.style.display === "none") return;
            if (event.key === "Escape") {
                event.preventDefault();
                closeEditModal();
                return;
            }
            if (event.key !== "Tab") return;

            const focusable = [...editModal.querySelectorAll(
                "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])"
            )].filter(element => element.getClientRects().length > 0);
            if (focusable.length === 0) {
                event.preventDefault();
                closeModalBtn.focus();
                return;
            }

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
        
        aspectRatioSelect.addEventListener("change", () => {
            if (cropper) {
                const val = parseFloat(aspectRatioSelect.value);
                cropper.setAspectRatio(val);
            }
        });

        qualityRange.addEventListener("input", () => {
            qualityValue.textContent = `${qualityRange.value}%`;
            updateEstimatedSize();
        });

        applyEditBtn.addEventListener("click", applyChanges);
    }

    function openEditModal(id) {
        currentEditingId = id;
        editModalOpener = document.activeElement;
        const fileData = selectedFiles.find(item => item.id === id);
        if (!fileData) return;

        qualityRange.value = 90;
        qualityValue.textContent = "90%";

        const reader = new FileReader();
        reader.onload = function(e) {
            imageToEdit.src = e.target.result;
            if (cropper) cropper.destroy();
            cropper = new Cropper(imageToEdit, {
                viewMode: 1,
                autoCropArea: 0.9,
                aspectRatio: NaN,
                ready() {
                    updateEstimatedSize();
                },
                crop() {
                    updateEstimatedSize();
                }
            });
            editModal.style.display = "flex";
            editModal.setAttribute("aria-hidden", "false");
            document.body.classList.add("lock");
            closeModalBtn.focus();
        };
        reader.readAsDataURL(fileData.file);
    }

    function closeEditModal() {
        editModal.style.display = "none";
        editModal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("lock");
        if (cropper) {
            cropper.destroy();
            cropper = null;
        }
        currentEditingId = null;
        if (editModalOpener?.isConnected) editModalOpener.focus();
        editModalOpener = null;
    }

    function updateEstimatedSize() {
        if (!cropper) return;
        const quality = qualityRange.value / 100;
        const canvas = cropper.getCroppedCanvas();
        if (!canvas) return;
        
        canvas.toBlob((blob) => {
            if (blob) {
                estimatedSize.textContent = formatFileSize(blob.size);
            }
        }, 'image/jpeg', quality);
    }

    function applyChanges() {
        if (!cropper || !currentEditingId) return;
        
        const quality = qualityRange.value / 100;
        const canvas = cropper.getCroppedCanvas({
            maxWidth: 4096,
            maxHeight: 4096,
            fillColor: '#fff',
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high'
        });

        if (!canvas) {
            alert("Không thể cắt ảnh. Vui lòng thử lại.");
            return;
        }

        canvas.toBlob((blob) => {
            if (!blob) return;

            const fileData = selectedFiles.find(item => item.id === currentEditingId);
            if (fileData) {
                URL.revokeObjectURL(fileData.previewUrl);
                
                // Chuyển ảnh đã cắt sang jpg để tối ưu nén
                const newFileName = `${fileData.baseName}_edited.jpg`;
                const newFile = new File([blob], newFileName, { type: "image/jpeg" });
                
                fileData.file = newFile;
                fileData.name = newFileName;
                fileData.extension = "jpg";
                fileData.size = newFile.size;
                fileData.previewUrl = URL.createObjectURL(newFile);
                fileData.isEdited = true;

                // Cập nhật lại Tag nhận diện dựa trên tên file mới
                fileData.analysis = tagEngine.analyzeFileName(fileData.name);

                closeEditModal();
                renderFiles(); // Render lại để cập nhật Tag và Dung lượng
            }
        }, 'image/jpeg', quality);
    }

    // ==========================================
    // LOGIC SUBMIT (GỬI LÊN SERVER)
    // ==========================================

    async function submitFiles() {
        if (selectedFiles.length === 0) {
            setSubmitStatus("Vui lòng chọn ít nhất một file.", "error");
            return;
        }
        const invalidFile = selectedFiles.find(item => !item.name.trim());
        if (invalidFile) {
            setSubmitStatus("Vui lòng nhập tên cho tất cả file.", "error");
            return;
        }
        
        submitButton.disabled = true;
        setSubmitStatus("Đang gửi đóng góp...", "");
        let activityWarning = "";

        try {
            for (let i = 0; i < selectedFiles.length; i++) {
                const fileData = selectedFiles[i];
                setSubmitStatus(`Đang gửi ${i + 1}/${selectedFiles.length}: ${fileData.name}`, "");

                const formData = new FormData();
                formData.append("file", fileData.file); 
                formData.append("name", fileData.name);
                formData.append("type", fileData.type);
                formData.append("analysis", JSON.stringify(fileData.analysis));
                const uploadSubAlbumSelect = document.getElementById("uploadSubAlbumIds");
                const subAlbumIds = uploadSubAlbumSelect
                    ? [...uploadSubAlbumSelect.selectedOptions].map(option => option.value)
                    : [];
                formData.append("subAlbumIds", JSON.stringify(subAlbumIds));

                const response = await fetch(`${WORKER_URL}/upload`, {
                    method: "POST",
                    body: formData
                });

                let result;
                try {
                    result = await response.json();
                } catch {
                    throw new Error(`Worker trả về phản hồi không hợp lệ. HTTP ${response.status}`);
                }

                if (!response.ok || !result.success) {
                    throw new Error(result.error || "Không thể gửi file.");
                }
                activityWarning = activityWarning || result.activityWarning || "";
            }
            
            setSubmitStatus(
                ["Đã gửi tất cả đóng góp thành công. Chờ admin duyệt.", activityWarning].filter(Boolean).join(" "),
                activityWarning ? "warning" : "success"
            );
            
            selectedFiles.forEach(fileData => URL.revokeObjectURL(fileData.previewUrl));
            selectedFiles = [];
            renderFiles();
        } catch (error) {
            console.error("Upload error:", error);
            setSubmitStatus(
                [error.message || "Có lỗi xảy ra khi gửi.", activityWarning].filter(Boolean).join(" "),
                "error"
            );
        } finally {
            submitButton.disabled = false;
        }
    }

    function setSubmitStatus(message, type) {
        submitStatus.textContent = message;
        submitStatus.className = "submit-status";
        if (type) submitStatus.classList.add(type);
    }

}
