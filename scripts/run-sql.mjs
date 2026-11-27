// Run the project's .sql files against the database in the DATABASE_* settings.
// Replaces the `mysql` command-line client, so it works the same for a local
// database and a hosted one (with TLS), and doesn't need MySQL on your PATH.
//
//   npm run db:setup        -> schema.sql + seed.sql   (uses .env.local)
//   npm run db:setup:prod   -> same, using .env.production.local
//
// Handles the `DELIMITER` blocks in schema.sql (triggers) like the mysql client does.
// The files say `grand_river_soccer`; that name is swapped for DATABASE_NAME.

import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import mysql from "mysql2/promise";
import { connectionOptions, databaseName, isLocalHost } from "./db-connect.mjs";

const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const assumeYes = process.argv.includes("--yes");
if (files.length === 0) {
  console.error("Usage: node --env-file=.env.local scripts/run-sql.mjs file.sql [more.sql] [--yes]");
  process.exit(1);
}

const dbName = databaseName();
const host = process.env.DATABASE_HOST ?? "localhost";

// schema.sql and demo.sql wipe data. On anything but this computer, make the
// person type the host name so it can't happen by accident.
const destructive = files.some((f) => /(^|\/)(schema|demo)\.sql$/.test(f));
if (destructive && !isLocalHost() && !assumeYes) {
  console.log(`\n${files.join(", ")} will ERASE data in database "${dbName}" on ${host}.`);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`Type the host name to continue: `)).trim();
  rl.close();
  if (answer !== host) {
    console.log("Stopped. Nothing was changed.");
    process.exit(1);
  }
}

/** Split a file into chunks the server can run, following DELIMITER lines. */
function chunks(sql) {
  const out = [];
  let delimiter = ";";
  let lines = [];
  const flush = () => {
    const text = lines.join("\n").trim();
    lines = [];
    if (!text) return;
    if (delimiter === ";") {
      out.push(text); // the server splits ordinary statements itself (multipleStatements)
    } else {
      // e.g. "//": each trigger body ends with the custom delimiter at the end of a line
      const escaped = delimiter.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
      for (const stmt of text.split(new RegExp(`${escaped}\\s*$`, "m"))) {
        if (stmt.trim()) out.push(stmt.trim());
      }
    }
  };
  for (const line of sql.split(/\r?\n/)) {
    const m = /^\s*DELIMITER\s+(\S+)\s*$/i.exec(line);
    if (m) {
      flush();
      delimiter = m[1];
    } else {
      lines.push(line);
    }
  }
  flush();
  return out;
}

const conn = await mysql.createConnection(connectionOptions({ multipleStatements: true }));
try {
  await conn.query("SET time_zone = '+00:00'"); // store times in UTC, like the site
  for (const file of files) {
    const sql = readFileSync(file, "utf8").replaceAll("grand_river_soccer", dbName);
    const parts = chunks(sql);
    for (const part of parts) await conn.query(part);
    console.log(`✓ ${file}`);
  }
} catch (err) {
  console.error(`✗ ${err.sqlMessage ?? err.message}`);
  process.exitCode = 1;
} finally {
  await conn.end();
}
