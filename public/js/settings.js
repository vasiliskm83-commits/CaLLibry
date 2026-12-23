
const profileName = document.getElementById("profileName");
const profileUsername = document.getElementById("profileUsername");

const displayNameInput = document.getElementById("displayName");
const usernameInput = document.getElementById("username");

const profileAvatar = document.getElementById("profileAvatar");
const avatarInput = document.getElementById("avatarInput");

const navigationAvatar = document.getElementById("navigationAvatar");
const navigationProfileName = document.getElementById("navigationProfileName");
const openMyProfile = document.getElementById("openMyProfile");

const saveProfileButton = document.getElementById("saveProfile");
const logoutButton = document.getElementById("logoutButton");
const settingsMessage = document.getElementById("settingsMessage");

// Показываем сообщения
function showMessage(message, isError = false) {
    settingsMessage.textContent = message;
    settingsMessage.style.color = isError ? "#d94b80" : "#32966a";
}

// Загружаем данные аккаунта
async function loadProfile() {
    try {
        const response = await fetch("/api/me");
        const data = await response.json();

        if (!response.ok) {
            window.location.href = "/auth.html";
            return;
        }

        const user = data.user;

        profileName.textContent = user.displayName;
        profileUsername.textContent = "@" + user.username;
        navigationProfileName.textContent = user.displayName;

        profileAvatar.src = user.avatar ||
            "data:image/svg+xml," + encodeURIComponent(
                '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100%" height="100%" rx="50" fill="#ffe2ed"/><text x="50%" y="58%" text-anchor="middle" font-size="42">💗</text></svg>'
            );

        navigationAvatar.src = profileAvatar.src;
        displayNameInput.value = user.displayName;
        usernameInput.value = "@" + user.username;

    } catch (error) {
        showMessage("Не удалось загрузить профиль.", true);
    }
}

// Сохраняем новое имя
saveProfileButton.addEventListener("click", async () => {
    const displayName = displayNameInput.value.trim();

    if (displayName.length < 2 || displayName.length > 30) {
        showMessage("Имя должно содержать от 2 до 30 символов.", true);
        return;
    }

    try {
        const response = await fetch("/api/profile", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ displayName })
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.message || "Не удалось сохранить имя.", true);
            return;
        }

        profileName.textContent = data.user.displayName;
        navigationProfileName.textContent = data.user.displayName;
        displayNameInput.value = data.user.displayName;

        showMessage("Профиль успешно обновлен! 💗");

    } catch (error) {
        showMessage("Ошибка соединения с сервером.", true);
    }
});

// Выход из аккаунта
logoutButton.addEventListener("click", async () => {
    const confirmed = confirm("Ты действительно хочешь выйти из аккаунта?");

    if (!confirmed) return;

    try {
        const response = await fetch("/api/logout", {
            method: "POST"
        });

        if (response.ok) {
            window.location.href = "/auth.html";
        } else {
            showMessage("Не удалось выйти из аккаунта.", true);
        }

    } catch (error) {
        showMessage("Ошибка соединения с сервером.", true);
    }
});

// Загрузка фотографии профиля
avatarInput.addEventListener("change", async () => {
    const file = avatarInput.files[0];

    if (!file) return;

    const formData = new FormData();
    formData.append("avatar", file);

    try {
        showMessage("Загружаем фотографию...");

        const response = await fetch("/api/profile/avatar", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            showMessage(data.message || "Ошибка загрузки.", true);
            return;
        }

        profileAvatar.src = data.avatar + "?t=" + Date.now();
        navigationAvatar.src = profileAvatar.src;

        settingsMessage.textContent = "Профиль успешно обновлен! 💗";
        settingsMessage.style.color = "#32966a";
        settingsMessage.style.display = "block";

    } catch (error) {
        showMessage("Не удалось загрузить фотографию.", true);
    }

    avatarInput.value = "";
});

// Открываем настройки при нажатии на профиль
openMyProfile.addEventListener("click", () => {
    document.querySelector('.nav-button[data-view="settings"]').click();
});

// Запускаем загрузку профиля
loadProfile();
