// JS ĐIỀU KHIỂN NÚT CÀI ĐẶT
document.addEventListener("DOMContentLoaded", function() {
    const settingsBtn = document.getElementById('fx-settings-btn');
    const settingsPanel = document.getElementById('fx-settings-panel');
    const closeBtn = document.getElementById('fx-close-btn');
    const toggleDust = document.getElementById('toggle-dust');
    const toggleRays = document.getElementById('toggle-rays');

    if (!settingsBtn) return;

    function closeSettingsPanel(restoreFocus = false) {
        settingsPanel.classList.add('fx-hidden');
        settingsPanel.setAttribute('aria-hidden', 'true');
        settingsBtn.setAttribute('aria-expanded', 'false');
        if (restoreFocus) settingsBtn.focus();
    }

    settingsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = settingsPanel.classList.contains('fx-hidden');
        settingsPanel.classList.toggle('fx-hidden', !isOpen);
        settingsPanel.setAttribute('aria-hidden', String(!isOpen));
        settingsBtn.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) closeBtn.focus();
    });

    closeBtn.addEventListener('click', () => {
        closeSettingsPanel(true);
    });

    // Đóng panel khi bấm ra ngoài
    document.addEventListener('click', (e) => {
        if (!settingsPanel.contains(e.target) && !settingsBtn.contains(e.target)) {
            closeSettingsPanel();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !settingsPanel.classList.contains('fx-hidden')) {
            closeSettingsPanel(true);
        }
    });

    // Lắng nghe thay đổi công tắc
    toggleDust.addEventListener('change', (e) => {
        window.fxSettings.dust = e.target.checked;
        window.dispatchEvent(new Event("fxsettingschange"));
    });

    toggleRays.addEventListener('change', (e) => {
        window.fxSettings.rays = e.target.checked;
        window.dispatchEvent(new Event("fxsettingschange"));
    });

        // Lắng nghe thanh trượt chỉnh số lượng bụi
    const dustAmountSlider = document.getElementById('dust-amount');
    const dustValDisplay = document.getElementById('dust-val');

    if (dustAmountSlider) {
        dustAmountSlider.addEventListener('input', (e) => {
            const val = e.target.value;
            dustValDisplay.textContent = val + '%';
            window.fxSettings.dustAmount = parseInt(val);
        });
    }
});