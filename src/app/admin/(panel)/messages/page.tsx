import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { getContactMessages } from "@/lib/admin-queries";
import { fmtDate, fmtTime } from "@/lib/format";
import { deleteMessage } from "./actions";

export const metadata = { title: "Messages" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  await requireAdmin();
  const [{ done }, messages] = await Promise.all([searchParams, getContactMessages()]);

  return (
    <>
      <h1 className="mb-2 font-display text-3xl uppercase text-brand-dark">Messages</h1>
      <p className="mb-6 text-gray-600">Sent from the Contact Us form. Reply by email.</p>
      {done === "deleted" && <Notice kind="success">Message deleted.</Notice>}

      {messages.length === 0 ? (
        <div className="card text-gray-600">No messages.</div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div key={m.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-semibold">{m.name}</span>{" "}
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message to Grand River Soccer Club")}`}
                    className="text-brand hover:underline"
                  >
                    {m.email}
                  </a>
                  <div className="text-sm text-gray-500">{fmtDate(m.created_at)} {fmtTime(m.created_at)}</div>
                </div>
                <form action={deleteMessage.bind(null, m.id)}>
                  <ConfirmButton message="Delete this message?">Delete</ConfirmButton>
                </form>
              </div>
              <p className="mt-3 whitespace-pre-line text-gray-700">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
