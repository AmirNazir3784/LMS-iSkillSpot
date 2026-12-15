import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth/guards";
import { getTicketThreadForAdmin } from "@/lib/data/support";
import { supportCategoryLabel } from "@/lib/support";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { ThreadMessages } from "@/components/support/thread-messages";
import { ReplyForm } from "@/components/support/reply-form";
import { TicketStatusButton } from "@/components/support/ticket-status-button";
import { ArrowLeft } from "lucide-react";

export default async function AdminSupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff();
  const { id } = await params;
  const ticket = await getTicketThreadForAdmin(id);
  if (!ticket) notFound();

  const closed = ticket.status === "CLOSED";

  return (
    <>
      <Button asChild variant="ghost" className="mb-4 px-0">
        <Link href="/admin/support"><ArrowLeft className="h-4 w-4" /> Support inbox</Link>
      </Button>

      <Card className="overflow-hidden">
        {/* Chat header (mockup navy strip) */}
        <div className="flex flex-wrap items-center gap-3 bg-[#12153f] px-5 py-4 text-white">
          <span
            aria-hidden
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-[#ffbf3b]"
          >
            {ticket.student.fullName.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-semibold">{ticket.subject}</h1>
            <p className="text-xs text-white/70">
              {supportCategoryLabel(ticket.category)} · {ticket.student.fullName} ({ticket.student.studentCode})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={ticket.status} />
            <TicketStatusButton ticketId={ticket.id} status={ticket.status} portal="admin" />
          </div>
        </div>

        <CardContent className="grid gap-2 border-b border-border px-5 py-3 text-sm sm:grid-cols-2">
          <p><span className="text-muted-foreground">Student: </span><span className="font-medium">{ticket.student.fullName}</span></p>
          <p><span className="text-muted-foreground">Student ID: </span><span className="font-medium">{ticket.student.studentCode}</span></p>
          <p><span className="text-muted-foreground">Email: </span><span className="font-medium">{ticket.student.email ?? "—"}</span></p>
          <p><span className="text-muted-foreground">Phone / WhatsApp: </span><span className="font-medium">{ticket.student.whatsapp ?? ticket.student.phone ?? "—"}</span></p>
        </CardContent>

        {closed && (
          <div className="border-b border-border bg-muted/50 px-5 py-3 text-sm">
            This ticket is <strong>closed</strong>. Replying (by you or the student) will reopen it.
          </div>
        )}

        <ThreadMessages
          messages={ticket.messages}
          viewerSide="staff"
          studentName={ticket.student.fullName}
          className="min-h-64 rounded-none p-4 sm:p-5"
        />

        <div className="border-t border-border bg-card px-4 py-3">
          <ReplyForm ticketId={ticket.id} portal="admin" closed={closed} />
        </div>
      </Card>
    </>
  );
}
