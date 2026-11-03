// Prints an ADMIN_PASSWORD_HASH for the given password. Usage: npm run hash-password -- 'your password'
// (Or pipe the password on stdin so it stays out of shell history.)
import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";

const password = process.argv[2] ?? readFileSync(0, "utf8").replace(/\n$/, "");
if (!password || password.length < 10) {
  console.error("Password must be at least 10 characters.");
  process.exit(1);
}
const [N, r, p] = [16384, 8, 1];
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64, { N, r, p });
console.log(["scrypt", N, r, p, salt.toString("base64"), hash.toString("base64")].join("$"));
