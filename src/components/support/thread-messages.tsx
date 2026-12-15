import { cn } from "@/lib/utils";
import type { SupportThreadMessage } from "@/lib/data/support";

function timeLabel(d: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Karachi",
  }).format(d);
}

/**
 * Ticket thread, WhatsApp-style chat bubbles: viewer's own messages
 * right in green, other side left in white. Own bubbles carry time +
 * ticks bottom-right: double grey = delivered (saved to other inbox),
 * double blue = read (other side opened the ticket, readAt set).
 */
export function ThreadMessages({
  messages,
  viewerSide,
  studentName,
  className,
}: {
  messages: SupportThreadMessage[];
  viewerSide: "student" | "staff";
  studentName: string;
  className?: string;
}) {
  if (messages.length === 0) {
    return <p className="text-sm text-muted-foreground">No messages yet.</p>;
  }
  return (
    <div className={cn("space-y-2 rounded-xl bg-[#ece5dd] p-4 dark:bg-muted/40", className)}>
      {messages.map((m) => {
        const own = m.side === viewerSide;
        const read = Boolean(m.readAt);
        return (
          <div key={m.id} className={cn("flex", own ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[85%] rounded-xl px-3 py-2 shadow-sm sm:max-w-[75%]",
                own
                  ? "rounded-tr-sm bg-[#d9fdd3] text-neutral-900"
                  : "rounded-tl-sm bg-white text-neutral-900 dark:bg-card dark:text-card-foreground"
              )}
            >
              {!own && (
                <p className="mb-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {m.side === "student" ? studentName : `Support team (${m.authorName})`}
                </p>
              )}
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {m.body}
                <span className="float-right ml-3 mt-2 inline-flex items-center gap-1 text-[11px] leading-none text-neutral-500 dark:text-muted-foreground">
                  {timeLabel(m.createdAt)}
                  {own && (
                    <span
                      aria-label={read ? "Read" : "Delivered"}
                      title={read ? "Read" : "Delivered"}
                      className={cn("text-[13px] font-bold tracking-[-4px]", read ? "text-sky-500" : "text-neutral-400")}
                    >
                      ✓✓
                    </span>
                  )}
                </span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
