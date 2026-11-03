import { signSession, verifySession } from "@/lib/session";
import { hashPassword, verifyPassword } from "@/lib/password";

const SECRET = "test-secret-that-is-at-least-32-characters-long";
const now = 1_800_000_000;

describe("signed session cookie", () => {
  it("round-trips a valid session", async () => {
    const token = await signSession({ sub: "admin@example.com", exp: now + 60 }, SECRET);
    expect(await verifySession(token, SECRET, now)).toEqual({ sub: "admin@example.com", exp: now + 60 });
  });

  it("rejects an expired session", async () => {
    const token = await signSession({ sub: "a", exp: now - 1 }, SECRET);
    expect(await verifySession(token, SECRET, now)).toBeNull();
  });

  it("rejects a tampered payload (someone editing the cookie to change who they are)", async () => {
    const token = await signSession({ sub: "a", exp: now + 60 }, SECRET);
    const [, sig] = token.split(".");
    const forged = btoa(JSON.stringify({ sub: "boss", exp: now + 99999 })).replace(/=+$/, "") + "." + sig;
    expect(await verifySession(forged, SECRET, now)).toBeNull();
  });

  it("rejects a token signed with a different secret", async () => {
    const token = await signSession({ sub: "a", exp: now + 60 }, SECRET);
    expect(await verifySession(token, SECRET + "x", now)).toBeNull();
  });

  it("never throws on junk", async () => {
    for (const junk of [undefined, "", "abc", "a.b.c", "!!!.???", "e30.e30"]) {
      expect(await verifySession(junk, SECRET, now)).toBeNull();
    }
    expect(await verifySession("x.y", undefined, now)).toBeNull();
  });

  it("refuses a short secret", async () => {
    await expect(signSession({ sub: "a", exp: now }, "short")).rejects.toThrow(/32 characters/);
  });
});

describe("password hashing", () => {
  it("verifies the right password and rejects the wrong one", async () => {
    const stored = await hashPassword("correct horse battery", 1024);
    expect(stored.startsWith("scrypt$1024$8$1$")).toBe(true);
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("correct horse batterY", stored)).toBe(false);
  });
  it("rejects a missing or malformed hash", async () => {
    expect(await verifyPassword("x", undefined)).toBe(false);
    expect(await verifyPassword("x", "plaintext")).toBe(false);
    expect(await verifyPassword("x", "scrypt$1$2$3$c2FsdA==$aGFzaA==")).toBe(false);
  });
});
