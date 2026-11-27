import { redirect } from "next/navigation";
import Notice from "@/components/Notice";
import PageHeader from "@/components/PageHeader";
import { getAdmin } from "@/lib/auth";
import { login } from "./actions";

export const metadata = { title: "Admin login", robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; out?: string }>;
}) {
  if (await getAdmin()) redirect("/admin");
  const { error, out } = await searchParams;

  return (
    <>
      <PageHeader title="Admin login" subtitle="For league staff." />
      <div className="mx-auto max-w-md px-4 py-10">
        {error === "locked" ? (
          <Notice kind="error">Too many wrong passwords. Wait 15 minutes and try again.</Notice>
        ) : error ? (
          <Notice kind="error">That email and password don&apos;t match an admin account.</Notice>
        ) : null}
        {out && <Notice kind="success">You&apos;re logged out.</Notice>}
        <form action={login} className="card space-y-5">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" autoComplete="username" required />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input className="input" id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button className="btn w-full" type="submit">Log in</button>
        </form>
      </div>
    </>
  );
}
