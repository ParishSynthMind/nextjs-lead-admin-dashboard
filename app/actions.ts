"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { requireSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { reopenStatus } from "@/lib/query";
import { RateLimiter } from "@/lib/rate-limit";
import { getRepository } from "@/lib/repo";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession } from "@/lib/session";

export interface LoginState {
  error?: string;
}

const loginLimiter = new RateLimiter(10, 60_000);

function sameText(a: string, b: string): boolean {
  const x = Buffer.from(a.toLowerCase());
  const y = Buffer.from(b.toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const adminEmail = process.env.ADMIN_EMAIL;
  const secret = process.env.SESSION_SECRET;
  if (!adminEmail || !process.env.ADMIN_PASSWORD_HASH || !secret || secret.length < 32) {
    return { error: "Login is not configured on this server." };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!loginLimiter.allow(ip)) return { error: "Too many attempts. Wait a minute and try again." };

  // Always run the password check, even for a wrong email, so timing doesn't reveal which was wrong.
  const passwordOk = await verifyPassword(password, process.env.ADMIN_PASSWORD_HASH);
  if (!sameText(email, adminEmail) || !passwordOk) return { error: "Email or password is wrong." };

  const token = await signSession(
    { sub: adminEmail, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS },
    secret,
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/leads") ? next : "/leads");
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

/** Mark handled (status becomes "contacted") or reopen (back to classified, or new if never scored). */
export async function setHandled(form: FormData): Promise<void> {
  await requireSession();
  const id = String(form.get("id") ?? "");
  const handled = form.get("handled") === "true";
  const repo = await getRepository();
  const lead = await repo.get(id);
  if (!lead) redirect("/leads");
  await repo.setStatus(id, handled ? "contacted" : reopenStatus(lead));
  revalidatePath("/leads");
  revalidatePath(`/leads/${id}`);
}
