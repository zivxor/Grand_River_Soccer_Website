// Create an admin account, or reset an existing admin's password.
// Usage: npm run admin:create
// Reads the database settings from .env.local, like the site does.

import { randomBytes, scrypt } from "node:crypto";
import { createInterface } from "node:readline";
import mysql from "mysql2/promise";

// Same format as src/lib/password.ts. Keep the two in sync.
function hashPassword(password) {
  const N = 16384, r = 8, p = 1;
  const salt = randomBytes(16);
  return new Promise((resolve, reject) =>
    scrypt(password, salt, 64, { N, r, p }, (err, key) =>
      err ? reject(err) : resolve(`scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${key.toString("base64")}`),
    ),
  );
}

function ask(question, { hidden = false } = {}) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) {
    // Print the question, then swallow the typed characters
    rl._writeToOutput = (s) => {
      if (s.startsWith(question)) rl.output.write(question);
    };
  }
  return new Promise((resolve) =>
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    }),
  );
}

const email = (await ask("Admin email: ")).toLowerCase();
const name = await ask("Name (shown in the admin area): ");
const password = await ask("Password (12+ characters): ", { hidden: true });
const again = await ask("Password again: ", { hidden: true });

if (!email.includes("@") || !name) {
  console.error("An email and a name are required.");
  process.exit(1);
}
if (password.length < 12) {
  console.error("Use a password of at least 12 characters.");
  process.exit(1);
}
if (password !== again) {
  console.error("The passwords don't match.");
  process.exit(1);
}

const db = await mysql.createConnection({
  host: process.env.DATABASE_HOST ?? "localhost",
  port: Number(process.env.DATABASE_PORT ?? 3306),
  user: process.env.DATABASE_USER ?? "root",
  password: process.env.DATABASE_PASSWORD ?? "",
  database: process.env.DATABASE_NAME ?? "grand_river_soccer",
});

const hash = await hashPassword(password);
const [res] = await db.query(
  `INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)
   ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash)`,
  [email, name, hash],
);
// A changed password logs that admin out everywhere
if (res.affectedRows === 2) {
  await db.query(
    "DELETE s FROM admin_sessions s JOIN admins a ON a.id = s.admin_id WHERE a.email = ?",
    [email],
  );
}
await db.end();

console.log(res.affectedRows === 1 ? `Created admin ${email}.` : `Updated admin ${email} and logged them out everywhere.`);
console.log("Log in at /admin/login");
