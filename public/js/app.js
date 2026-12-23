
// ==========================================
// CaLLibry - Main Messenger Application
// ==========================================

// ==========================================
// MAIN ELEMENTS
// ==========================================

const chatList = document.querySelector(".chat-list");
const messagesContainer = document.querySelector(".messages");
const messageInput = document.querySelector(".message-input input");
const messageButtons = document.querySelectorAll(".message-input button");
const searchInput = document.querySelector(".search input");
const newChatButton = document.querySelector("#newChatButton");

const headerTitle = document.querySelector(".chat-header h2");
const headerStatus = document.querySelector(".chat-header p");
const headerAvatar = document.querySelector(".chat-header .avatar");

// Check that all required HTML elements exist.
if (
    !chatList ||
    !messagesContainer ||
    !messageInput ||
    !searchInput ||
    !newChatButton ||
    !headerTitle ||
    !headerStatus ||
    !headerAvatar ||
    messageButtons.length < 2
) {
    console.error("CaLLibry: Some HTML elements are missing.");

} else {

    // ==========================================
    // SEARCH RESULTS
    // ==========================================

    const searchResultsContainer = document.createElement("div");
    searchResultsContainer.className = "search-results";

    chatList.parentNode.insertBefore(
        searchResultsContainer,
        chatList
    );

    // ==========================================
    // CHAT DATA
    // ==========================================

    
const chats = Array.from(
    chatList.querySelectorAll(".chat")
).map(element => {
    const chat = {
        title: element.querySelector(".chat-info h3")?.textContent || "Новый чат",
        preview: element.querySelector(".chat-info p")?.textContent || "",
        avatar: element.querySelector(".avatar")?.textContent || "👤",
        time: element.querySelector(".time")?.textContent || "",
        userId: null,
        messages: []
    };

    // Связываем HTML-элемент с объектом чата
    element._chatData = chat;

    return chat;
});

    // Save example messages from the first chat.
    if (chats.length > 0) {
        messagesContainer.querySelectorAll(".message").forEach(message => {
            chats[0].messages.push({
                text: message.textContent,
                type: message.classList.contains("outgoing")
                    ? "outgoing"
                    : "incoming"
            });
        });
    }

    let activeChat = 0;
    let currentUser = null;
    let searchResults = [];
    let searchTimeout = null;

    // ==========================================
    // CONNECT CHAT ELEMENT
    // ==========================================

    function connectChatElement(element, chat) {
        element.addEventListener("click", () => {
            const index = chats.indexOf(chat);

            if (index !== -1) {
                openChat(index);
            }
        });
    }

    // Connect chats already present in HTML.
    chatList.querySelectorAll(".chat").forEach((element, index) => {
        if (chats[index]) {
            connectChatElement(element, chats[index]);
        }
    });

    // ==========================================
    // CREATE CHAT ELEMENT
    // ==========================================

// Сохранение настроек переписки на сервере
async function saveChatSetting(userId, settings) {
    try {
        const response = await fetch(
            `/api/chats/${userId}/settings`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(settings)
            }
        );

        if (!response.ok) {
            alert("Не удалось сохранить настройки чата.");
            return false;
        }

        return true;

    } catch (error) {
        console.error("Ошибка настроек чата:", error);
        alert("Не удалось связаться с сервером.");
        return false;
    }
}


// Сортировка: закреплённые чаты всегда сверху
function sortCaLLibryChatElements() {
    const elements = Array.from(
        chatList.querySelectorAll(".chat")
    );

    elements.sort((a, b) => {
        const pinnedA = a._chatData?.isPinned ? 1 : 0;
        const pinnedB = b._chatData?.isPinned ? 1 : 0;

        return pinnedB - pinnedA;
    });

    elements.forEach(element => {
        chatList.appendChild(element);
    });
}

   
function createChatElement(chat) {
    const chatElement = document.createElement("div");
    chatElement.className = "chat";
    chatElement._chatData = chat;

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = chat.avatar;

    const info = document.createElement("div");
    info.className = "chat-info";

    const title = document.createElement("h3");
    title.textContent = chat.title;

    const preview = document.createElement("p");
    preview.textContent = chat.preview;

    const time = document.createElement("span");
    time.className = "time";
    time.textContent = chat.time;

    info.append(title, preview);

    // Кнопка с тремя точками
    const menuButton = document.createElement("button");
    menuButton.className = "chat-menu-button";
    menuButton.type = "button";
    menuButton.textContent = "⋮";
    menuButton.title = "Действия с чатом";

    // Меню действий
    const menu = document.createElement("div");
    menu.className = "chat-menu";
    menu.hidden = true;

    const pinButton = document.createElement("button");
    pinButton.type = "button";
    pinButton.textContent = chat.isPinned
        ? "Открепить чат"
        : "Закрепить сверху";

    const archiveButton = document.createElement("button");
    archiveButton.type = "button";
    archiveButton.textContent = "В архив";

    const contactButton = document.createElement("button");
    contactButton.type = "button";
    contactButton.textContent = chat.isContact
        ? "Удалить из контактов"
        : "Добавить в контакты";

    menu.append(pinButton, archiveButton, contactButton);

    // Открытие и закрытие меню
    menuButton.addEventListener("click", event => {
        event.stopPropagation();

        document.querySelectorAll(".chat-menu").forEach(otherMenu => {
            if (otherMenu !== menu) {
                otherMenu.hidden = true;
            }
        });

        menu.hidden = !menu.hidden;
    });

    // Закрепление чата
    pinButton.addEventListener("click", async event => {
        event.stopPropagation();

        const newValue = !chat.isPinned;

        const success = await saveChatSetting(
            chat.userId,
            { isPinned: newValue }
        );

        if (!success) return;

        chat.isPinned = newValue;
        pinButton.textContent = newValue
            ? "Открепить чат"
            : "Закрепить сверху";

        menu.hidden = true;
        sortCaLLibryChatElements();
    });

    // Архивирование чата
    archiveButton.addEventListener("click", async event => {
        event.stopPropagation();

        const success = await saveChatSetting(
            chat.userId,
            { isArchived: true }
        );

        if (!success) return;

        chat.isArchived = true;
        chatElement.remove();
        menu.hidden = true;
    });

    // Добавление или удаление контакта
    contactButton.addEventListener("click", async event => {
        event.stopPropagation();

        try {
            const response = await fetch(
                `/api/contacts/${chat.userId}`,
                {
                    method: chat.isContact ? "DELETE" : "POST"
                }
            );

            if (!response.ok) {
                alert("Не удалось изменить список контактов.");
                return;
            }

            chat.isContact = !chat.isContact;

            contactButton.textContent = chat.isContact
                ? "Удалить из контактов"
                : "Добавить в контакты";

            menu.hidden = true;

        } catch (error) {
            console.error("Ошибка контактов:", error);
            alert("Не удалось связаться с сервером.");
        }
    });

    chatElement.append(
        avatar,
        info,
        time,
        menuButton,
        menu
    );

    chatList.appendChild(chatElement);

    connectChatElement(chatElement, chat);

    return chatElement;
}


    // ==========================================
    // LOAD CURRENT USER
    // ==========================================

    async function loadCurrentUser() {
        try {
            const response = await fetch("/api/me");

            if (!response.ok) {
                console.error("Не удалось загрузить пользователя.");
                return;
            }

            const data = await response.json();

            currentUser = data.user || null;

            console.log("Текущий пользователь:", currentUser);

        } catch (error) {
            console.error("Ошибка загрузки пользователя:", error);
        }
    }

    // ==========================================
    // LOAD SAVED CHATS
    // ==========================================

    
async function loadSavedChats() {
    try {
        const response = await fetch("/api/chats");

        if (!response.ok) {
            console.error("Не удалось загрузить список чатов.");
            return;
        }

        const data = await response.json();

        const savedChats = Array.isArray(data.chats)
            ? data.chats
            : [];

        savedChats.forEach(savedChat => {

            const existingChat = chats.find(chat =>
                String(chat.userId) === String(savedChat.userId)
            );

            if (existingChat) {
                existingChat.isPinned = savedChat.isPinned;
                existingChat.isArchived = savedChat.isArchived;
                existingChat.isContact = savedChat.isContact;
                return;
            }

            const newChat = {
                userId: savedChat.userId,
                title: savedChat.displayName || "Пользователь",
                preview: savedChat.lastMessage || "Начните общение 💗",
                avatar: savedChat.avatar ? "🖼️" : "👤",
                time: "недавно",
                messages: [],

                isPinned: savedChat.isPinned,
                isArchived: savedChat.isArchived,
                isContact: savedChat.isContact
            };

            chats.push(newChat);

            createChatElement(newChat);
        });

        sortCaLLibryChatElements();

        console.log("Список сохранённых чатов загружен!");

    } catch (error) {
        console.error("Ошибка загрузки чатов:", error);
    }
}


// ==========================================
// CaLLibry — Загрузка архива
// ==========================================

async function loadArchivedChats() {
    try {
        const response = await fetch("/api/chats?archived=true");

        if (!response.ok) {
            console.error("Не удалось загрузить архив.");
            return;
        }

        const data = await response.json();
        const archivedChats = Array.isArray(data.chats)
            ? data.chats
            : [];

        const archiveList = document.getElementById("archiveList");
        const archiveEmpty = document.getElementById("archiveEmpty");

        if (!archiveList || !archiveEmpty) return;

        archiveList.innerHTML = "";

        archivedChats.forEach(savedChat => {
            const element = document.createElement("div");
            element.className = "archive-chat";

            const name = document.createElement("strong");
            name.textContent = savedChat.displayName || "Пользователь";

            const preview = document.createElement("p");
            preview.textContent = savedChat.lastMessage || "Архивированная переписка";

            const restoreButton = document.createElement("button");
            restoreButton.type = "button";
            restoreButton.textContent = "Вернуть";

            restoreButton.addEventListener("click", async () => {
                const success = await saveChatSetting(
                    savedChat.userId,
                    { isArchived: false }
                );

                if (!success) return;

                element.remove();

                const chat = chats.find(item =>
                    String(item.userId) === String(savedChat.userId)
                );

                if (chat) {
                    chat.isArchived = false;
                    createChatElement(chat);
                    sortCaLLibryChatElements();
                } else {
                    await loadSavedChats();
                }

                archiveEmpty.hidden = archiveList.children.length > 0;
            });

            element.append(name, preview, restoreButton);
            archiveList.appendChild(element);
        });

        archiveEmpty.hidden = archivedChats.length > 0;

    } catch (error) {
        console.error("Ошибка загрузки архива:", error);
    }
}

window.loadArchivedChats = loadArchivedChats;

    // ==========================================
    // DISPLAY MESSAGES
    // ==========================================

    function renderMessages() {
        messagesContainer.innerHTML = "";

        const chat = chats[activeChat];

        if (!chat) {
            return;
        }

        if (chat.messages.length === 0) {
            const welcome = document.createElement("div");
            welcome.className = "welcome";

            const title = document.createElement("h2");
            title.textContent = "Начни общение в CaLLibry! 💗";

            const description = document.createElement("p");
            description.textContent = "Напиши первое сообщение.";

            welcome.append(title, description);

            messagesContainer.appendChild(welcome);

            return;
        }

        chat.messages.forEach(message => {
            const bubble = document.createElement("div");

            bubble.className = "message " + message.type;
            bubble.textContent = message.text;

            messagesContainer.appendChild(bubble);
        });

        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    // ==========================================
    // LOAD MESSAGES FROM DATABASE
    // ==========================================

    async function loadConversationMessages(chat) {
        if (!chat || !chat.userId || !currentUser) {
            return;
        }

        try {
            const response = await fetch(
                `/api/messages/${chat.userId}`
            );

            if (!response.ok) {
                console.error("Не удалось загрузить историю сообщений.");
                return;
            }

            const data = await response.json();

            const serverMessages = Array.isArray(data.messages)
                ? data.messages
                : [];

            chat.messages = serverMessages.map(message => ({
                text: message.message,
                type: String(message.senderId) === String(currentUser.id)
                    ? "outgoing"
                    : "incoming"
            }));

            // Update the screen only if this chat is still open.
            if (chats[activeChat] === chat) {
                renderMessages();
            }

            console.log("История сообщений загружена!");

        } catch (error) {
            console.error("Ошибка загрузки сообщений:", error);
        }
    }

    // ==========================================
    // OPEN CHAT
    // ==========================================

   
function openChat(index) {
    if (!chats[index]) {
        return;
    }

    activeChat = index;

    const chat = chats[index];

    const chatElements = chatList.querySelectorAll(".chat");

    chatElements.forEach(element => {
        element.classList.remove("active");

        if (element._chatData === chat) {
            element.classList.add("active");
        }
    });

    headerTitle.textContent = chat.title;
    headerStatus.textContent = "Личные сообщения";
    headerAvatar.textContent = chat.avatar;

    renderMessages();

    // Load saved messages for registered users.
    if (chat.userId && currentUser) {
        loadConversationMessages(chat);
    }
}

    // ==========================================
    // UPDATE CHAT PREVIEW
    // ==========================================

   
function updateChatPreview(chat) {
    const chatElements = Array.from(chatList.querySelectorAll(".chat"));
    const index = chats.indexOf(chat);
    const element = chatElements.find(el => el._chatData === chat);

    if (!element || index === -1) {
        return;
    }

    const preview = element.querySelector(".chat-info p");
    const time = element.querySelector(".time");

    if (preview) {
        preview.textContent = chat.preview;
    }

    if (time) {
        time.textContent = chat.time;
    }

    // Перемещаем активный чат наверх списка
    chatList.prepend(element);
}

    // ==========================================
    // SEND MESSAGE
    // ==========================================

    async function sendMessage() {
        const text = messageInput.value.trim();

        if (text === "") {
            return;
        }

        const chat = chats[activeChat];

        if (!chat) {
            alert("Сначала выберите чат.");
            return;
        }

        // Send messages to registered users through the server.
        if (chat.userId) {

            if (!currentUser) {
                alert("Сначала войдите в аккаунт.");
                return;
            }

            try {
                const response = await fetch("/api/messages", {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        receiverId: chat.userId,
                        message: text
                    })
                });

                const data = await response.json();

                if (!response.ok) {
                    alert(data.message || "Не удалось отправить сообщение.");
                    return;
                }

                messageInput.value = "";

                chat.preview = text;
                chat.time = "сейчас";

                updateChatPreview(chat);

                await loadConversationMessages(chat);

                console.log("Сообщение успешно сохранено!");

            } catch (error) {
                console.error("Ошибка отправки сообщения:", error);

                alert("Не удалось связаться с сервером.");
            }

            return;
        }

        // Local messages for chats without registered users.
        chat.messages.push({
            text: text,
            type: "outgoing"
        });

        chat.preview = text;
        chat.time = "сейчас";

        messageInput.value = "";

        updateChatPreview(chat);
        renderMessages();
    }

    // Send with the button.
    messageButtons[1].addEventListener("click", sendMessage);

    // Send with Enter.
    messageInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            sendMessage();
        }
    });

    // ==========================================
    // SEARCH USERS AND CHATS
    // ==========================================

    searchInput.addEventListener("input", () => {
        const searchText = searchInput.value.trim().toLowerCase();

        // Hide chats that do not match.
        chatList.querySelectorAll(".chat").forEach(element => {
            const name = element.querySelector(".chat-info h3")
                ?.textContent.toLowerCase() || "";

            element.style.display = name.includes(searchText)
                ? "flex"
                : "none";
        });

        clearTimeout(searchTimeout);

        searchResultsContainer.innerHTML = "";

        if (searchText.length < 2) {
            searchResults = [];
            return;
        }

        // Wait until the user finishes typing.
        searchTimeout = setTimeout(async () => {
            try {
                const response = await fetch(
                    `/api/users/search?q=${encodeURIComponent(searchText)}`
                );

                if (!response.ok) {
                    console.error("Не удалось выполнить поиск пользователей.");
                    return;
                }

                const data = await response.json();

                searchResults = Array.isArray(data.users)
                    ? data.users
                    : [];

                renderUserSearchResults();

                console.log("Найденные пользователи:", searchResults);

            } catch (error) {
                console.error("Ошибка поиска:", error);
            }
        }, 300);
    });

    // ==========================================
    // DISPLAY SEARCH RESULTS
    // ==========================================

    function renderUserSearchResults() {
        searchResultsContainer.innerHTML = "";

        if (searchResults.length === 0) {
            const emptyMessage = document.createElement("p");

            emptyMessage.textContent = "Пользователи не найдены";
            emptyMessage.className = "search-empty";

            searchResultsContainer.appendChild(emptyMessage);

            return;
        }

        searchResults.forEach(user => {
            const item = document.createElement("div");

            item.className = "search-user";
            item.style.cursor = "pointer";

            item.addEventListener("click", () => {
                openUserChat(user);
            });

            const avatar = document.createElement("div");

            avatar.className = "avatar";
            avatar.textContent = user.avatar ? "🖼️" : "👤";

            const info = document.createElement("div");
            info.className = "chat-info";

            const name = document.createElement("h3");
            name.textContent = user.displayName;

            const username = document.createElement("p");
            username.textContent = "@" + user.username;

            info.append(name, username);
            item.append(avatar, info);

            searchResultsContainer.appendChild(item);
        });
    }

    // ==========================================
    // OPEN OR CREATE CHAT WITH USER
    // ==========================================

    function openUserChat(user) {

        // Check whether this user already has a chat.
        const existingIndex = chats.findIndex(chat =>
            String(chat.userId) === String(user.id)
        );

        if (existingIndex !== -1) {
            clearSearch();
            openChat(existingIndex);
            return;
        }

        const newChat = {
            userId: user.id,
            title: user.displayName,
            preview: "Начните общение 💗",
            avatar: user.avatar ? "🖼️" : "👤",
            time: "сейчас",
            messages: []
        };

        chats.push(newChat);

        createChatElement(newChat);

        clearSearch();

        openChat(chats.length - 1);
    }

    // ==========================================
    // CLEAR SEARCH
    // ==========================================

    function clearSearch() {
        searchInput.value = "";

        searchResults = [];

        searchResultsContainer.innerHTML = "";

        chatList.querySelectorAll(".chat").forEach(element => {
            element.style.display = "flex";
        });
    }

    // ==========================================
    // CREATE NEW LOCAL CHAT
    // ==========================================

    function createNewChat() {
        const name = prompt("Введите имя нового собеседника:");

        if (name === null || name.trim() === "") {
            return;
        }

        const cleanName = name.trim();

        // Check for an existing chat.
        const existingIndex = chats.findIndex(chat =>
            chat.title.toLowerCase() === cleanName.toLowerCase()
        );

        if (existingIndex !== -1) {
            clearSearch();
            openChat(existingIndex);
            return;
        }

        const newChat = {
            userId: null,
            title: cleanName,
            preview: "Новый чат",
            avatar: "👤",
            time: "сейчас",
            messages: []
        };

        chats.push(newChat);

        createChatElement(newChat);

        clearSearch();

        openChat(chats.length - 1);
    }

    // Connect the new chat button.
    newChatButton.addEventListener("click", createNewChat);

    // ==========================================
    // START APPLICATION
    // ==========================================

    async function startApplication() {
        await loadCurrentUser();

        await loadSavedChats();

        if (chats.length > 0) {
            openChat(0);
        }

        console.log("CaLLibry is ready! 💗");
    }

    startApplication();
}
