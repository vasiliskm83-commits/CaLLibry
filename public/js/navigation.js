
/* ==========================================
   CaLLibry — Навигация
========================================== */

(function () {

    const navigationButtons = document.querySelectorAll(".nav-button");

    const conversation = document.querySelector(".conversation");
    const settingsView = document.getElementById("settingsView");

    const sidebar = document.querySelector(".sidebar");
    const newChatButton = document.getElementById("newChatButton");

    const archiveView = document.getElementById("archiveView");
    const archiveButton = document.getElementById("archiveButton");
    const archiveBackButton = document.getElementById("archiveBackButton");

    const messenger = document.querySelector(".messenger");

    // Создаём раздел контактов
    const contactsView = document.createElement("main");

    contactsView.className = "contacts-view";
    contactsView.id = "contactsView";

    contactsView.innerHTML = `
        <div class="contacts-content">
            <h1>Мои контакты 💗</h1>
            <p>Найди друзей через поиск.</p>

            <div class="contacts-hint">
                Введи имя или логин пользователя в строку поиска,
                чтобы найти новых друзей в CaLLibry.
            </div>
        </div>
    `;

    messenger.appendChild(contactsView);

    function isMobile() {
        return window.innerWidth <= 700;
    }

    let currentView = "chats";

    function switchView(viewName) {
        currentView = viewName;

        conversation.hidden = true;
        settingsView.hidden = true;
        contactsView.hidden = true;
        sidebar.hidden = true;

        if (archiveView) {
            archiveView.hidden = true;
        }

        if (newChatButton) {
            newChatButton.hidden = true;
        }

        if (viewName === "chats") {
            sidebar.hidden = false;
            conversation.hidden = isMobile();
        }

        if (viewName === "contacts") {
            contactsView.hidden = false;
        }

        if (viewName === "settings") {
            settingsView.hidden = false;
        }

        if (viewName === "archive" && archiveView) {
            archiveView.hidden = false;
        }

        const activeView = viewName === "archive" ? "chats" : viewName;

        navigationButtons.forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.view === activeView
            );
        });
    }

    // Открываем архив
   
if (archiveButton) {
    archiveButton.addEventListener("click", () => {
        switchView("archive");

        if (typeof window.loadArchivedChats === "function") {
            window.loadArchivedChats();
        }
    });
}


    // Возвращаемся к чатам
    if (archiveBackButton) {
        archiveBackButton.addEventListener("click", () => {
            switchView("chats");
        });
    }

    // Открытие переписки на телефоне
    window.showConversationOnMobile = function () {
        if (!isMobile()) return;

        sidebar.hidden = true;
        conversation.hidden = false;
    };

    // Возвращение к списку чатов на телефоне
    window.showChatListOnMobile = function () {
        if (!isMobile()) return;

        sidebar.hidden = false;
        conversation.hidden = true;
    };

    navigationButtons.forEach(button => {
        button.addEventListener("click", () => {
            switchView(button.dataset.view);
        });
    });

    window.addEventListener("resize", () => {
        switchView(currentView);
    });

    switchView("chats");

    console.log("Навигация CaLLibry подключена! 💗");

})();
