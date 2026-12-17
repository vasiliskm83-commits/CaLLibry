// ==========================================
// CaLLibry - Main Messenger Application
// ==========================================

// Main elements
const chatList = document.querySelector(".chat-list");
// Container for user search results
const searchResultsContainer = document.createElement("div");
searchResultsContainer.className = "search-results";

chatList.parentNode.insertBefore(
    searchResultsContainer,
    chatList
);
const messagesContainer = document.querySelector(".messages");
const messageInput = document.querySelector(".message-input input");
const messageButtons = document.querySelectorAll(".message-input button");
const searchInput = document.querySelector(".search input");
const newChatButton = document.querySelector("#newChatButton");

const headerTitle = document.querySelector(".chat-header h2");
const headerStatus = document.querySelector(".chat-header p");
const headerAvatar = document.querySelector(".chat-header .avatar");

// Check that all required elements exist
if (
    !chatList ||
    !messagesContainer ||
    !messageInput ||
    !searchInput ||
    !newChatButton ||
    messageButtons.length < 2
) {
    console.error("CaLLibry: Some HTML elements are missing.");
} else {

// ==========================================
// CHAT DATA
// ==========================================

const chats = Array.from(
    document.querySelectorAll(".chat")
).map(element => ({
    title: element.querySelector(".chat-info h3").textContent,
    preview: element.querySelector(".chat-info p").textContent,
    avatar: element.querySelector(".avatar").textContent,
    time: element.querySelector(".time").textContent,
    messages: []
}));

// Save initial messages in the first chat
messagesContainer.querySelectorAll(".message").forEach(message => {
    chats[0].messages.push({
        text: message.textContent,
        type: message.classList.contains("outgoing")
            ? "outgoing"
            : "incoming"
    });
});

let activeChat = 0;
// Current logged-in user
let currentUser = null;

// Search results from the server
let searchResults = [];
// Load current user
async function loadCurrentUser() {
    try {
        const response = await fetch("/api/me");

        if (!response.ok) {
            console.error("Не удалось загрузить пользователя.");
            return;
        }

        const data = await response.json();

        currentUser = data.user;

        console.log("Текущий пользователь:", currentUser);

    } catch (error) {
        console.error("Ошибка загрузки пользователя:", error);
    }
    // ==========================================
// LOAD SAVED CHATS
// ==========================================

async function wChats() {
    try {
        const response = await fetch("/api/chats");

        if (!response.ok) {
            console.error("Не удалось загрузить список чатов.");
            return;
        }

        const data = await response.json();

        data.chats.forEach(savedChat => {
            const existingIndex = chats.findIndex(chat =>
                chat.userId === savedChat.userId
            );

            if (existingIndex !== -1) {
                return;
            }

            const newChat = {
                userId: savedChat.userId,
                title: savedChat.displayName,
                preview: savedChat.lastMessage,
                avatar: savedChat.avatar ? "🖼️" : "👤",
                time: savedChat.createdAt,
                messages: []
            };

            chats.push(newChat);

            const chatElement = document.createElement("div");
            chatElement.className = "chat";

            const avatar = document.createElement("div");
            avatar.className = "avatar";
            avatar.textContent = newChat.avatar;

            const info = document.createElement("div");
            info.className = "chat-info";

            const title = document.createElement("h3");
            title.textContent = newChat.title;

            const preview = document.createElement("p");
            preview.textContent = newChat.preview;

            const time = document.createElement("span");
            time.className = "time";
            time.textContent = "недавно";

            info.append(title, preview);
            chatElement.append(avatar, info, time);

            chatList.appendChild(chatElement);

            chatElement.addEventListener("click", () => {
                openChat(chats.indexOf(newChat));
            });
        });

        console.log("Список сохранённых чатов загружен!");

    } catch (error) {
        console.error("Ошибка загрузки чатов:", error);
    }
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

        data.chats.forEach(savedChat => {
            const existingIndex = chats.findIndex(chat =>
                chat.userId === savedChat.userId
            );

            if (existingIndex !== -1) {
                return;
            }

            const newChat = {
                userId: savedChat.userId,
                title: savedChat.displayName,
                preview: savedChat.lastMessage,
                avatar: savedChat.avatar ? "🖼️" : "👤",
                time: savedChat.createdAt,
                messages: []
            };

            chats.push(newChat);

            const chatElement = document.createElement("div");
            chatElement.className = "chat";

            const avatar = document.createElement("div");
            avatar.className = "avatar";
            avatar.textContent = newChat.avatar;

            const info = document.createElement("div");
            info.className = "chat-info";

            const title = document.createElement("h3");
            title.textContent = newChat.title;

            const preview = document.createElement("p");
            preview.textContent = newChat.preview;

            const time = document.createElement("span");
            time.className = "time";
            time.textContent = "недавно";

            info.append(title, preview);
            chatElement.append(avatar, info, time);

            chatList.appendChild(chatElement);

            chatElement.addEventListener("click", () => {
                openChat(chats.indexOf(newChat));
            });
        });

        console.log("Список сохранённых чатов загружен!");

    } catch (error) {
        console.error("Ошибка загрузки чатов:", error);
    }
}

// ==========================================
// DISPLAY MESSAGES
// ==========================================


function renderMessages() {
    messagesContainer.innerHTML = "";

    const chat = chats[activeChat];

    if (!chat) return;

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
    try {
        const response = await fetch(`/api/messages/${chat.userId}`);

        if (!response.ok) {
            console.error("Не удалось загрузить историю сообщений.");
            return;
        }

        const data = await response.json();

        chat.messages = data.messages.map(message => ({
            text: message.message,
            type: message.senderId === currentUser.id
                ? "outgoing"
                : "incoming"
        }));

        // Update the screen only if this chat is still open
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
    if (!chats[index]) return;

    activeChat = index;

    document.querySelectorAll(".chat").forEach((element, i) => {
        element.classList.toggle("active", i === index);
    });

    const chat = chats[index];

    headerTitle.textContent = chat.title;
    headerStatus.textContent = "Личные сообщения";
    headerAvatar.textContent = chat.avatar;

    renderMessages();

    // Load saved messages for registered users
    if (chat.userId && currentUser) {
        loadConversationMessages(chat);
    }
}
   
// Connect existing chats
document.querySelectorAll(".chat").forEach((element, index) => {
    element.addEventListener("click", () => {
        openChat(index);
    });
});

// ==========================================
// SEND MESSAGE
// ==========================================

async function sendMessage() {
    const text = messageInput.value.trim();

    if (text === "") return;

    const chat = chats[activeChat];

    // Send messages to registered users through the server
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

            const selectedChat = document.querySelectorAll(".chat")[activeChat];

            if (selectedChat) {
                selectedChat.querySelector(".chat-info p").textContent = text;
                selectedChat.querySelector(".time").textContent = "сейчас";
            }

            await loadConversationMessages(chat);

            console.log("Сообщение успешно сохранено!");

        } catch (error) {
            console.error("Ошибка отправки сообщения:", error);
            alert("Не удалось связаться с сервером.");
        }

        return;
    }

    // Local messages for chats without registered users
    chat.messages.push({
        text: text,
        type: "outgoing"
    });

    chat.preview = text;
    chat.time = "сейчас";

    const selectedChat = document.querySelectorAll(".chat")[activeChat];

    if (selectedChat) {
        selectedChat.querySelector(".chat-info p").textContent = text;
        selectedChat.querySelector(".time").textContent = "сейчас";
    }

    messageInput.value = "";

    renderMessages();
}
  
// Send with button
messageButtons[1].addEventListener("click", sendMessage);

// Send with Enter
messageInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        sendMessage();
    }
});

// ==========================================
// SEARCH USERS AND CHATS
// ==========================================

let searchTimeout = null;

searchInput.addEventListener("input", () => {
    const searchText = searchInput.value.trim().toLowerCase();

    // Hide chats that do not match
    document.querySelectorAll(".chat").forEach(element => {
        const name = element.querySelector(".chat-info h3")
            .textContent.toLowerCase();

        element.style.display = name.includes(searchText)
            ? "flex"
            : "none";
    });

    clearTimeout(searchTimeout);

    if (searchText.length < 2) {
        searchResults = [];
        return;
    }

    // Wait until the user finishes typing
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

            searchResults = data.users;
           renderUserSearchResults();
            console.log("Найденные пользователи:", searchResults);

        } catch (error) {
            console.error("Ошибка поиска:", error);
        }
    }, 300);
});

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
function openUserChat(user) {
    // Check if this user already has a chat
    const existingIndex = chats.findIndex(chat =>
        chat.userId === user.id
    );

    if (existingIndex !== -1) {
        openChat(existingIndex);
        return;
    }

    // Create a new personal chat
    const newChat = {
        userId: user.id,
        title: user.displayName,
        preview: "Начните общение 💗",
        avatar: "👤",
        time: "сейчас",
        messages: []
    };

    chats.push(newChat);

    // Create chat element
    const chatElement = document.createElement("div");
    chatElement.className = "chat";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = newChat.avatar;

    const info = document.createElement("div");
    info.className = "chat-info";

    const title = document.createElement("h3");
    title.textContent = newChat.title;

    const preview = document.createElement("p");
    preview.textContent = newChat.preview;

    const time = document.createElement("span");
    time.className = "time";
    time.textContent = newChat.time;

    info.append(title, preview);
    chatElement.append(avatar, info, time);

    chatList.appendChild(chatElement);

    chatElement.addEventListener("click", () => {
        openChat(chats.indexOf(newChat));
    });

    // Clear search
    searchInput.value = "";
    searchResultsContainer.innerHTML = "";

    document.querySelectorAll(".chat").forEach(element => {
        element.style.display = "flex";
    });

    // Open conversation
    openChat(chats.length - 1);
}
// ==========================================
// CREATE NEW CHAT
// ==========================================

function createNewChat() {
    const name = prompt("Введите имя нового собеседника:");

    if (name === null || name.trim() === "") {
        return;
    }

    const cleanName = name.trim();

    // Check for an existing chat
    const existingIndex = chats.findIndex(chat =>
        chat.title.toLowerCase() === cleanName.toLowerCase()
    );

    if (existingIndex !== -1) {
        openChat(existingIndex);
        searchInput.value = "";

        document.querySelectorAll(".chat").forEach(element => {
            element.style.display = "flex";
        });

        return;
    }

    const newChat = {
        title: cleanName,
        preview: "Новый чат",
        avatar: "👤",
        time: "сейчас",
        messages: []
    };

    chats.push(newChat);

    // Create chat HTML elements
    const chatElement = document.createElement("div");
    chatElement.className = "chat";

    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = newChat.avatar;

    const info = document.createElement("div");
    info.className = "chat-info";

    const title = document.createElement("h3");
    title.textContent = cleanName;

    const preview = document.createElement("p");
    preview.textContent = newChat.preview;

    const time = document.createElement("span");
    time.className = "time";
    time.textContent = newChat.time;

    info.append(title, preview);
    chatElement.append(avatar, info, time);

    chatList.appendChild(chatElement);

    // Connect the new chat
    chatElement.addEventListener("click", () => {
        openChat(chats.indexOf(newChat));
    });

    // Clear search and show all chats
    searchInput.value = "";

    document.querySelectorAll(".chat").forEach(element => {
        element.style.display = "flex";
    });

    // Open the new chat
    openChat(chats.length - 1);
}

// Connect new chat button
newChatButton.addEventListener("click", createNewChat);

// ==========================================
// START APPLICATION
// ==========================================
async function startApplication() {
    await loadCurrentUser();

    await loadSavedChats();

    openChat(0);

    console.log("CaLLibry is ready! 💗");
}

startApplication();

}

