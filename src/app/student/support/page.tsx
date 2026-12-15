import Link from "next/link";
import { requireStudentSelf } from "@/lib/auth/guards";
import { getMyTickets, getSupportContact } from "@/lib/data/support";
import { supportCategoryLabel } from "@/lib/support";
import { PageHeader, EmptyState } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { SupportContactCard } from "@/components/support/contact-card";
import { TicketForm } from "@/components/support/ticket-form";
import { cn, formatDate } from "@/lib/utils";

/**
 * Help & Support, WhatsApp-style: left column is the chat list
 * ("My requests" — avatar, subject, last-message preview, date,
 * status pill, unread badge), right column keeps the direct-contact
 * card and the ask-for-help form. Stacks on mobile.
 */
export default async function StudentSupportPage() {
  const { student } = await requireStudentSelf();
  const [contact, tickets] = await Promise.all([getSupportContact(), getMyTickets(student.id)]);

  return (
    <>
      <PageHeader title="Help & Support" description="Ask the admin team for help — replies land right here" />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(320px,420px)_1fr]">
        {/* Chat list */}
        <Card className="overflow-hidden">
          <div className="bg-[#12153f] px-5 py-4 text-white">
            <p className="font-semibold">My requests</p>
            <p className="text-xs text-white/70">
              {tickets.length === 0
                ? "No conversations yet"
                : `${tickets.length} conversation${tickets.length === 1 ? "" : "s"} with the admin team`}
            </p>
          </div>
          <CardContent className="p-0">
            {tickets.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No support requests yet."
                  hint="When you ask for help, your requests and the replies will appear here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {tickets.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/student/support/${t.id}`}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                    >
                      <span
                        aria-hidden
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#12153f] text-base font-bold text-[#ffbf3b]"
                      >
                        {t.subject.trim().charAt(0).toUpperCase() || "?"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span
                            className={cn(
                              "truncate text-sm",
                              t.unreadCount > 0 ? "font-bold" : "font-semibold"
                            )}
                          >
                            {t.subject}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 text-[11px]",
                              t.unreadCount > 0
                                ? "font-semibold text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground"
                            )}
                          >
                            {formatDate(t.lastMessageAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 flex items-center justify-between gap-2">
                          <span className="truncate text-xs text-muted-foreground">
                            {t.lastMessagePreview ?? supportCategoryLabel(t.category)}
                          </span>
                          {t.unreadCount > 0 && (
                            <span
                              aria-label={`${t.unreadCount} unread repl${t.unreadCount === 1 ? "y" : "ies"}`}
                              className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1 text-[11px] font-bold text-white"
                            >
                              {t.unreadCount}
                            </span>
                          )}
                        </span>
                        <span className="mt-1.5 flex items-center gap-2">
                          <StatusBadge status={t.status} />
                          <span className="text-[11px] text-muted-foreground">
                            {supportCategoryLabel(t.category)} · {t.messageCount} message
                            {t.messageCount === 1 ? "" : "s"}
                          </span>
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Contact + new request */}
        <div className="space-y-6">
          <SupportContactCard contact={contact} />
          <TicketForm />
        </div>
      </div>
    </>
  );
}
