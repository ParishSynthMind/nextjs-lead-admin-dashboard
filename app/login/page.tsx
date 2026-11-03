import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { dataSource } from "@/lib/repo";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getSession()) redirect("/leads");
  const { next } = await searchParams;
  return (
    <div className="login-wrap">
      <LoginForm next={typeof next === "string" ? next : "/leads"} />
      {dataSource() === "demo" && process.env.DEMO_LOGIN_HINT && (
        <p className="hint">{process.env.DEMO_LOGIN_HINT}</p>
      )}
    </div>
  );
}
