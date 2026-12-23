const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const databasePath = path.join(__dirname, "callibry.sqlite");

let db;

async function initializeDatabase() {
    const SQL = await initSqlJs();

    if (fs.existsSync(databasePath)) {
        const fileBuffer = fs.readFileSync(databasePath);
        db = new SQL.Database(fileBuffer);
    } else {
        db = new SQL.Database();
    }

    const tableInfo = db.exec("PRAGMA table_info(users)");

    if (tableInfo.length === 0) {
        createUsersTable();
    } else {
        const columns = tableInfo[0].values.map(column => column[1]);

        if (!columns.includes("display_name")) {
            migrateUsersTable();
        }
    }
const userColumns = db.exec("PRAGMA table_info(users)");

if (
    userColumns.length > 0 &&
    !userColumns[0].values.some(column => column[1] === "avatar")
) {
    db.run("ALTER TABLE users ADD COLUMN avatar TEXT");
    saveDatabase();
    console.log("Avatar column added successfully!");
}
// Create messages table
    db.run(`
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL,
            receiver_id INTEGER NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (sender_id) REFERENCES users(id),
            FOREIGN KEY (receiver_id) REFERENCES users(id)
        )
    `);

    saveDatabase();

    console.log("Messages table is ready!");

    console.log("CaLLibry database is ready!");
}

function createUsersTable() {
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            display_name TEXT NOT NULL,
            username TEXT NOT NULL UNIQUE,
            email TEXT UNIQUE,
            email_verified INTEGER DEFAULT 0,
            password TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `);

    saveDatabase();
}

function migrateUsersTable() {
    const oldUsers = db.exec("SELECT * FROM users");

    db.run(`
        CREATE TABLE users_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            display_name TEXT NOT NULL,
            username TEXT NOT NULL UNIQUE,
            email TEXT UNIQUE,
            email_verified INTEGER DEFAULT 0,
            password TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `);
    // Настройки переписок CaLLibry
    db.run(`
        CREATE TABLE IF NOT EXISTS chat_settings (
            owner_id INTEGER NOT NULL,
            other_user_id INTEGER NOT NULL,
            is_pinned INTEGER DEFAULT 0,
            is_archived INTEGER DEFAULT 0,
            PRIMARY KEY (owner_id, other_user_id),
            FOREIGN KEY (owner_id) REFERENCES users(id),
            FOREIGN KEY (other_user_id) REFERENCES users(id)
        )
    `);

    // Контакты пользователей CaLLibry
    db.run(`
        CREATE TABLE IF NOT EXISTS contacts (
            owner_id INTEGER NOT NULL,
            contact_id INTEGER NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (owner_id, contact_id),
            FOREIGN KEY (owner_id) REFERENCES users(id),
            FOREIGN KEY (contact_id) REFERENCES users(id)
        )
    `);
    if (oldUsers.length > 0) {
        const columns = oldUsers[0].columns;

        for (const row of oldUsers[0].values) {
            const user = {};

            columns.forEach((column, index) => {
                user[column] = row[index];
            });

            db.run(
                `INSERT INTO users_new
                (id, display_name, username, email, password, created_at)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    user.id,
                    user.username,
                    `user${user.id}`,
                    user.email || null,
                    user.password,
                    user.created_at || null
                ]
            );
        }
    }

    db.run("DROP TABLE users");
    db.run("ALTER TABLE users_new RENAME TO users");

    saveDatabase();

    console.log("CaLLibry users table successfully updated!");
}

function saveDatabase() {
    if (!db) return;

    const data = db.export();
    const buffer = Buffer.from(data);

    fs.writeFileSync(databasePath, buffer);
}

function getDatabase() {
    if (!db) {
        throw new Error("Database is not initialized");
    }

    return db;
}

module.exports = {
    initializeDatabase,
    getDatabase,
    saveDatabase
};