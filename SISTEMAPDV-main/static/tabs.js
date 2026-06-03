document.addEventListener('DOMContentLoaded', function () {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    function activateTabById(targetId) {
        if (!targetId) return false;
        const target = document.getElementById(targetId);
        if (!target) return false;

        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(tc => tc.classList.remove('active'));
        const btn = document.querySelector(`.tab-btn[data-tab="${targetId}"]`);
        if (btn) btn.classList.add('active');
        target.classList.add('active');
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return true;
    }

    function activateTab(btn) {
        activateTabById(btn.dataset.tab);
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', function (e) {
            // If data-tab is present, treat as an in-page tab and prevent navigation
            if (btn.dataset.tab) {
                e.preventDefault();
                activateTab(btn);
            }
            // Otherwise allow the normal navigation (external page)
        });
    });

    function activateHashTab() {
        const hash = window.location.hash.replace('#', '');
        return activateTabById(hash);
    }

    if (window.location.hash) activateHashTab();
    window.addEventListener('hashchange', activateHashTab);

    // If no tab content is active, activate the first internal tab
    if (!document.querySelector('.tab-content.active')) {
        const first = document.querySelector('.tab-btn[data-tab]');
        if (first) activateTab(first);
    }
});
