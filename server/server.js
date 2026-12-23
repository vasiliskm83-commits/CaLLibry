const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const {
    initializeDatabase,
    getDatabase,
    saveDatabase
} = require("../database/database");

const app = express();
const uploadDirectory = path.join(__dirname, "../public/uploads");

if (!fs.existsSync(uploadDirectory)) {
    fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadDirectory);
    },

    filename: (req, file, callback) => {
        const extension = file.mimetype === "image/png"
            ? ".png"
            : file.mimetype === "image/webp"
                ? ".webp"
                : ".jpg";

        const uniqueName =
            "avatar-" + req.session.user.id + "-" + Date.now() + extension;

        callback(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return callback(new Error("Разрешены только JPG, PNG и WebP."));
        }

        callback(null, true);
    }
});

const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "10kb" }));


// Настройки сессий CaLLibry
app.set("trust proxy", 1);

app.use(session({
    secret: process.env.SESSION_SECRET || "callibry-development-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
}));


app.use(express.static(path.join(__dirname, "..", "public")));

// Find a user by their unique username
function findUserByUsername(username) {
    const db = getDatabase();

    const statement = db.prepare(
        "SELECT * FROM users WHERE username = ?"
    );

    statement.bind([username]);

    const user = statement.step()
        ? statement.getAsObject()
        : null;

    statement.free();

    return user;
}

// Registration
app.post("/api/register", async (req, res) => {
    try {
        const { displayName, username, password } = req.body;

        if (
            typeof displayName !== "string" ||
            typeof username !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Заполни все поля правильно."
            });
        }

        const cleanName = displayName.trim();
        const cleanUsername = username.trim().toLowerCase();

        if (cleanName.length < 2 || cleanName.length > 30) {
            return res.status(400).json({
                message: "Имя должно содержать от 2 до 30 символов."
            });
        }

        if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
            return res.status(400).json({
                message: "Логин должен содержать 3–20 символов: английские буквы, цифры или _."
            });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                message: "Пароль должен содержать от 8 до 72 символов."
            });
        }

        if (findUserByUsername(cleanUsername)) {
            return res.status(409).json({
                message: "Этот логин уже занят. Придумай другой."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const db = getDatabase();

        db.run(
            `INSERT INTO users
            (display_name, username, password)
            VALUES (?, ?, ?)`,
            [cleanName, cleanUsername, passwordHash]
        );

        saveDatabase();

        const user = findUserByUsername(cleanUsername);

        req.session.user = {
            id: user.id,
            displayName: user.display_name,
            username: user.username,
            email: user.email || null
        };

        res.status(201).json({
            message: "Аккаунт CaLLibry успешно создан!",
            user: req.session.user
        });

    } catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            message: "Не удалось создать аккаунт."
        });
    }
});

// Login
app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Введи логин и пароль."
            });
        }

        const cleanUsername = username
            .trim()
            .replace(/^@/, "")
            .toLowerCase();

        const user = findUserByUsername(cleanUsername);

        if (!user) {
            return res.status(401).json({
                message: "Неверный логин или пароль."
            });
        }

        const passwordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordCorrect) {
            return res.status(401).json({
                message: "Неверный логин или пароль."
            });
        }

        req.session.user = {
            id: user.id,
            displayName: user.display_name,
            username: user.username,
            email: user.email || null
        };

        res.json({
            message: "Вход выполнен успешно!",
            user: req.session.user
        });

    } catch (error) {
        console.error("Login error:", error);
// 
        res.status(500).json({
            message: "Не удалось выполнить вход."
        });
    }
});

// Current user
app.get("/api/me", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Ты не вошла в аккаунт."
        });
    }

    const db = getDatabase();

    const statement = db.prepare(`
        SELECT id, display_name, username, email, avatar
        FROM users
        WHERE id = ?
    `);

    statement.bind([req.session.user.id]);

    let user = null;

    if (statement.step()) {
        const row = statement.getAsObject();

        user = {
            id: row.id,
            displayName: row.display_name,
            username: row.username,
            email: row.email,
            avatar: row.avatar
        };
    }

    statement.free();

    if (!user) {
        return res.status(404).json({
            message: "Пользователь не найден."
        });
    }

    req.session.user = user;

    res.json({ user });
});


// Update profile
app.put("/api/profile", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Ты не вошла в аккаунт."
        });
    }

    const { displayName } = req.body;

    if (
        typeof displayName !== "string" ||
        displayName.trim().length < 2 ||
        displayName.trim().length > 30
    ) {
        return res.status(400).json({
            message: "Имя должно содержать от 2 до 30 символов."
        });
    }

    const cleanName = displayName.trim();
    const db = getDatabase();

    db.run(
        "UPDATE users SET display_name = ? WHERE id = ?",
        [cleanName, req.session.user.id]
    );

    saveDatabase();

    req.session.user.displayName = cleanName;

    res.json({
        message: "Имя успешно обновлено!",
        user: req.session.user
    });
});


// Upload profile avatar
app.post("/api/profile/avatar", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    upload.single("avatar")(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                message: error.code === "LIMIT_FILE_SIZE"
                    ? "Фотография не должна превышать 5 МБ."
                    : error.message
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Выбери фотографию."
            });
        }

        const avatarPath = "/uploads/" + req.file.filename;
        const db = getDatabase();

        db.run(
            "UPDATE users SET avatar = ? WHERE id = ?",
            [avatarPath, req.session.user.id]
        );

        saveDatabase();

        req.session.user.avatar = avatarPath;

        res.json({
            message: "Фотография профиля обновлена! 💗",
            avatar: avatarPath
        });
    });
});
// Search users
app.get("/api/users/search", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    const query = String(req.query.q || "").trim();

    if (query.length < 2) {
        return res.json({ users: [] });
    }

    const db = getDatabase();

    const statement = db.prepare(`
        SELECT id, display_name, username, avatar
        FROM users
        WHERE id != ?
        AND (
            LOWER(display_name) LIKE LOWER(?)
            OR LOWER(username) LIKE LOWER(?)
        )
        ORDER BY display_name
        LIMIT 20
    `);

    const searchPattern = `%${query}%`;

    statement.bind([
        req.session.user.id,
        searchPattern,
        searchPattern
    ]);

    const users = [];

    while (statement.step()) {
        const user = statement.getAsObject();

        users.push({
            id: user.id,
            displayName: user.display_name,
            username: user.username,
            avatar: user.avatar
        });
    }

    statement.free();

    res.json({ users });
});
// ==========================================
// MESSAGES
// ==========================================

// Send message
app.post("/api/messages", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    const { receiverId, message } = req.body;

    if (
        !Number.isInteger(receiverId) ||
        typeof message !== "string" ||
        message.trim().length === 0 ||
        message.trim().length > 2000
    ) {
        return res.status(400).json({
            message: "Проверь текст сообщения."
        });
    }

    if (receiverId === req.session.user.id) {
        return res.status(400).json({
            message: "Нельзя отправить сообщение самому себе."
        });
    }

    try {
        const db = getDatabase();

        const userCheck = db.prepare(
            "SELECT id FROM users WHERE id = ?"
        );

        userCheck.bind([receiverId]);

        const recipientExists = userCheck.step();

        userCheck.free();

        if (!recipientExists) {
            return res.status(404).json({
                message: "Получатель не найден."
            });
        }

        db.run(
            `INSERT INTO messages
            (sender_id, receiver_id, message)
            VALUES (?, ?, ?)`,
            [
                req.session.user.id,
                receiverId,
                message.trim()
            ]
        );

        saveDatabase();

        res.status(201).json({
            message: "Сообщение отправлено!",
            messageId: db.exec(
                "SELECT last_insert_rowid() AS id"
            )[0].values[0][0]
        });

    } catch (error) {
        console.error("Send message error:", error);

        res.status(500).json({
            message: "Не удалось отправить сообщение."
        });
    }
});


// Load conversation history
app.get("/api/messages/:userId", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    const otherUserId = Number(req.params.userId);

    if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
        return res.status(400).json({
            message: "Некорректный пользователь."
        });
    }

    try {
        const db = getDatabase();

        const statement = db.prepare(`
            SELECT
                id,
                sender_id,
                receiver_id,
                message,
                created_at
            FROM messages
            WHERE
                (sender_id = ? AND receiver_id = ?)
                OR
                (sender_id = ? AND receiver_id = ?)
            ORDER BY id ASC
        `);

        statement.bind([
            req.session.user.id,
            otherUserId,
            otherUserId,
            req.session.user.id
        ]);

        const messages = [];

        while (statement.step()) {
            const row = statement.getAsObject();

            messages.push({
                id: row.id,
                senderId: row.sender_id,
                receiverId: row.receiver_id,
                message: row.message,
                createdAt: row.created_at
            });
        }

        statement.free();

        res.json({ messages });

    } catch (error) {
        console.error("Load messages error:", error);

        res.status(500).json({
            message: "Не удалось загрузить сообщения."
        });
    }
});
// ==========================================
// LOAD CHAT LIST
// ==========================================


// ==========================================
// CaLLibry — Загрузка списка чатов
// ==========================================

app.get("/api/chats", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    try {
        const db = getDatabase();
        const currentUserId = req.session.user.id;

        // Если запрошен архив, загружаем архивированные чаты
        const showArchived = req.query.archived === "true" ? 1 : 0;

        const statement = db.prepare(`
            SELECT
                u.id AS user_id,
                u.display_name,
                u.username,
                u.avatar,
                latest.message AS last_message,
                latest.created_at,
                latest.sender_id,

                COALESCE(cs.is_pinned, 0) AS is_pinned,
                COALESCE(cs.is_archived, 0) AS is_archived,

                CASE
                    WHEN c.contact_id IS NOT NULL THEN 1
                    ELSE 0
                END AS is_contact

            FROM (
                SELECT
                    CASE
                        WHEN sender_id = ?
                        THEN receiver_id
                        ELSE sender_id
                    END AS other_user_id,
                    MAX(id) AS last_message_id
                FROM messages
                WHERE sender_id = ? OR receiver_id = ?
                GROUP BY other_user_id
            ) AS conversations

            JOIN users u
                ON u.id = conversations.other_user_id

            JOIN messages latest
                ON latest.id = conversations.last_message_id

            LEFT JOIN chat_settings cs
                ON cs.owner_id = ?
                AND cs.other_user_id = u.id

            LEFT JOIN contacts c
                ON c.owner_id = ?
                AND c.contact_id = u.id

            WHERE COALESCE(cs.is_archived, 0) = ?

            ORDER BY
                COALESCE(cs.is_pinned, 0) DESC,
                latest.id DESC
        `);

        statement.bind([
            currentUserId,
            currentUserId,
            currentUserId,
            currentUserId,
            currentUserId,
            showArchived
        ]);

        const chats = [];

        while (statement.step()) {
            const row = statement.getAsObject();

            chats.push({
                userId: row.user_id,
                displayName: row.display_name,
                username: row.username,
                avatar: row.avatar,
                lastMessage: row.last_message,
                createdAt: row.created_at,
                senderId: row.sender_id,

                isPinned: Boolean(row.is_pinned),
                isArchived: Boolean(row.is_archived),
                isContact: Boolean(row.is_contact)
            });
        }

        statement.free();

        res.json({ chats });

    } catch (error) {
        console.error("Load chats error:", error);

        res.status(500).json({
            message: "Не удалось загрузить список чатов."
        });
    }
});


// ==========================================
// CaLLibry — Настройки переписок
// ==========================================

// Закрепление и архивирование чатов
app.put("/api/chats/:userId/settings", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    const ownerId = req.session.user.id;
    const otherUserId = Number(req.params.userId);

    if (!Number.isInteger(otherUserId) || otherUserId <= 0 || otherUserId === ownerId) {
        return res.status(400).json({
            message: "Некорректный пользователь."
        });
    }

    const { isPinned, isArchived } = req.body;

    if (
        (isPinned !== undefined && typeof isPinned !== "boolean") ||
        (isArchived !== undefined && typeof isArchived !== "boolean") ||
        (isPinned === undefined && isArchived === undefined)
    ) {
        return res.status(400).json({
            message: "Некорректные настройки чата."
        });
    }

    const db = getDatabase();

    const userExists = db.exec(
        "SELECT id FROM users WHERE id = ?",
        [otherUserId]
    );

    if (userExists.length === 0 || userExists[0].values.length === 0) {
        return res.status(404).json({
            message: "Пользователь не найден."
        });
    }

    const currentSettings = db.exec(
        `SELECT is_pinned, is_archived
         FROM chat_settings
         WHERE owner_id = ? AND other_user_id = ?`,
        [ownerId, otherUserId]
    );

    let pinned = 0;
    let archived = 0;

    if (currentSettings.length > 0 && currentSettings[0].values.length > 0) {
        pinned = currentSettings[0].values[0][0];
        archived = currentSettings[0].values[0][1];
    }

    if (isPinned !== undefined) {
        pinned = isPinned ? 1 : 0;
    }

    if (isArchived !== undefined) {
        archived = isArchived ? 1 : 0;
    }

    db.run(
        `INSERT OR REPLACE INTO chat_settings
         (owner_id, other_user_id, is_pinned, is_archived)
         VALUES (?, ?, ?, ?)`,
        [ownerId, otherUserId, pinned, archived]
    );

    saveDatabase();

    res.json({
        success: true,
        isPinned: Boolean(pinned),
        isArchived: Boolean(archived)
    });
});


// ==========================================
// CaLLibry — Контакты
// ==========================================

// Получение списка контактов
app.get("/api/contacts", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    const db = getDatabase();

    const result = db.exec(
        `SELECT
            u.id AS userId,
            u.display_name AS displayName,
            u.username,
            u.avatar
         FROM contacts c
         JOIN users u ON u.id = c.contact_id
         WHERE c.owner_id = ?
         ORDER BY u.display_name COLLATE NOCASE`,
        [req.session.user.id]
    );

    const contacts = [];

    if (result.length > 0) {
        result[0].values.forEach(row => {
            contacts.push({
                userId: row[0],
                displayName: row[1],
                username: row[2],
                avatar: row[3]
            });
        });
    }

    res.json({ contacts });
});


// Добавление человека в контакты
app.post("/api/contacts/:userId", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    const ownerId = req.session.user.id;
    const contactId = Number(req.params.userId);

    if (!Number.isInteger(contactId) || contactId <= 0 || contactId === ownerId) {
        return res.status(400).json({
            message: "Некорректный пользователь."
        });
    }

    const db = getDatabase();

    const userExists = db.exec(
        "SELECT id FROM users WHERE id = ?",
        [contactId]
    );

    if (userExists.length === 0 || userExists[0].values.length === 0) {
        return res.status(404).json({
            message: "Пользователь не найден."
        });
    }

    db.run(
        `INSERT OR IGNORE INTO contacts (owner_id, contact_id)
         VALUES (?, ?)`,
        [ownerId, contactId]
    );

    saveDatabase();

    res.json({
        success: true,
        message: "Пользователь добавлен в контакты."
    });
});


// Удаление человека из контактов
app.delete("/api/contacts/:userId", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            message: "Сначала войди в аккаунт."
        });
    }

    const contactId = Number(req.params.userId);

    if (!Number.isInteger(contactId) || contactId <= 0) {
        return res.status(400).json({
            message: "Некорректный пользователь."
        });
    }

    const db = getDatabase();

    db.run(
        `DELETE FROM contacts
         WHERE owner_id = ? AND contact_id = ?`,
        [req.session.user.id, contactId]
    );

    saveDatabase();

    res.json({
        success: true,
        message: "Контакт удалён."
    });
});
// Logout
app.post("/api/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).json({
                message: "Не удалось выйти из аккаунта."
            });
        }

        res.clearCookie("connect.sid");

        res.json({
            message: "Выход выполнен успешно."
        });
    });
});

// Start server
async function startServer() {
    try {
        await initializeDatabase();

        app.listen(PORT, () => {
            console.log("CaLLibry server is running!");
            console.log(`Open: http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("Server startup error:", error);
    }
}

startServer();
