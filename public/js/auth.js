// CaLLibry - Registration and Login

const registerForm = document.querySelector("#registerForm");
const loginForm = document.querySelector("#loginForm");

const showLoginButton = document.querySelector("#showLogin");
const showRegisterButton = document.querySelector("#showRegister");

const formTitle = document.querySelector("#formTitle");
const formDescription = document.querySelector("#formDescription");
const authMessage = document.querySelector("#authMessage");

// Show messages
function showMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.style.color = isError ? "#d9305c" : "#299764";
}

// Switch to login
showLoginButton.addEventListener("click", () => {
    registerForm.classList.add("hidden");
    loginForm.classList.remove("hidden");

    formTitle.textContent = "С возвращением!";
    formDescription.textContent = "Войди в свой аккаунт CaLLibry";

    showMessage("");
});

// Switch to registration
showRegisterButton.addEventListener("click", () => {
    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");

    formTitle.textContent = "Создать аккаунт";
    formDescription.textContent = "Присоединяйся к CaLLibry!";

    showMessage("");
});

// Registration
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const displayName = document
        .querySelector("#displayName")
        .value.trim();

    const username = document
        .querySelector("#registerUsername")
        .value.trim()
        .toLowerCase();

    const password = document
        .querySelector("#registerPassword")
        .value;

    const button = registerForm.querySelector(
        'button[type="submit"]'
    );

    button.disabled = true;
    button.textContent = "Создаём аккаунт...";

    try {
        const response = await fetch("/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                displayName,
                username,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Ошибка регистрации.");
        }

        showMessage(data.message + " Перенаправляем...");

        setTimeout(() => {
            window.location.href = "/";
        }, 1000);

    } catch (error) {
        showMessage(
            error.message || "Не удалось связаться с сервером.",
            true
        );
    } finally {
        button.disabled = false;
        button.textContent = "Зарегистрироваться";
    }
});

// Login
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = document
        .querySelector("#loginUsername")
        .value.trim();

    const password = document
        .querySelector("#loginPassword")
        .value;

    const button = loginForm.querySelector(
        'button[type="submit"]'
    );

    button.disabled = true;
    button.textContent = "Входим...";

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Ошибка входа.");
        }

        showMessage(data.message + " Перенаправляем...");

        setTimeout(() => {
            window.location.href = "/";
        }, 1000);

    } catch (error) {
        showMessage(
            error.message || "Не удалось связаться с сервером.",
            true
        );
    } finally {
        button.disabled = false;
        button.textContent = "Войти";
    }
});

// Check current session
async function checkLogin() {
    try {
        const response = await fetch("/api/me");

        if (response.ok) {
            window.location.href = "/";
        }
    } catch (error) {
        console.log("Could not check login status.");
    }
}

    checkLogin();


