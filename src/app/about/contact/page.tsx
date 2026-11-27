import Notice from "@/components/Notice";
import PageHeader from "@/components/PageHeader";
import Prose from "@/components/Prose";
import { getPage } from "@/lib/queries";
import { sendContactMessage } from "./actions";

export const metadata = { title: "Contact Us" };

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const [{ sent, error }, page] = await Promise.all([searchParams, getPage("contact")]);

  return (
    <>
      <PageHeader
        title="Contact Us"
        crumbs={[{ label: "Home", href: "/" }, { label: "About Us", href: "/about" }, { label: "Contact Us" }]}
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-2">
        <div>{page && <Prose body={page.body} />}</div>

        <form action={sendContactMessage} className="card space-y-4">
          {sent && <Notice kind="success">Thanks! We&apos;ll get back to you soon.</Notice>}
          {error && <Notice kind="error">Please fill in every field with a valid email.</Notice>}
          <div>
            <label className="label" htmlFor="name">Name</label>
            <input className="input" id="name" name="name" required />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" required />
          </div>
          <div>
            <label className="label" htmlFor="message">Message</label>
            <textarea className="input min-h-32" id="message" name="message" required />
          </div>
          <button className="btn" type="submit">Send message</button>
        </form>
      </div>
    </>
  );
}
