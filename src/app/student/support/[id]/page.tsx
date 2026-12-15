import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudentSelf } from "@/lib/auth/guards";
import { getMyTicketThread } from "@/lib/data/support";
import { supportCategoryLabel } from "@/lib/support";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { ThreadMessages } from "@/components/support/thread-messages";
import { ReplyForm } from "@/components/support/reply-form";
import { TicketStatusButton } from "@/components/support/ticket-status-button";
import { ArrowLeft } from "lucide-react";

export default async function StudentSupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { student } = await requireStudentSelf();
  const { id } = await params;
  // Ownership is enforced in the data layer: another student's ticket
  // returns null here and 404s, exactly like a missing ticket.
  const ticket = await getMyTicketThread(student.id, id);
  if (!ticket) notFound();

  const closed = ticket.status === "CLOSED";

  return (
    <>
      <Button asChild variant="ghost" className="mb-4 px-0">
        <Link href="/student/support"><ArrowLeft className="h-4 w-4" /> All my requests</Link>
      </Button>

      <Card className="overflow-hidden">
        {/* Chat header (mockup navy strip) */}
        <div className="flex flex-wrap items-center gap-3 bg-[#12153f] px-5 py-4 text-white">
          <span
            aria-hidden
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-[#ffbf3b]"
          >
            {ticket.subject.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-semibold">{ticket.subject}</h1>
            <p className="text-xs text-white/70">
              {supportCategoryLabel(ticket.category)} · Opened by you · Admin team replies here
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={ticket.status} />
            <TicketStatusButton ticketId={ticket.id} status={ticket.status} portal="student" />
          </div>
        </div>

        {closed && (
          <div className="border-b border-border bg-muted/50 px-5 py-3 text-sm">
            This ticket is <strong>closed</strong>. If your issue is back, reply below and it will reopen.
          </div>
        )}

        <ThreadMessages
          messages={ticket.messages}
          viewerSide="student"
          studentName={ticket.student.fullName}
          className="min-h-64 rounded-none p-4 sm:p-5"
        />

        <div className="border-t border-border bg-card px-4 py-3">
          <ReplyForm ticketId={ticket.id} portal="student" closed={closed} />
        </div>
      </Card>
    </>
  );
}
