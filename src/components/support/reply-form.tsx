"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminReply, studentReply } from "@/lib/actions/support";
import { SUPPORT_BODY_MAX } from "@/lib/support";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import { Label } from "@/components/ui/label";

export function ReplyForm({
  ticketId,
  portal,
  closed,
}: {
  ticketId: string;
  portal: "student" | "admin";
  closed: boolean;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = portal === "student"
      ? await studentReply({ ticketId, body })
      : await adminReply({ ticketId, body });
    setPending(false);
    if (res.ok) {
      setBody("");
      router.refresh();
    } else {
      setError(res.error);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="flex items-end gap-2">
        <Label htmlFor="reply-body" className="sr-only">Reply</Label>
        <textarea
          id="reply-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          rows={2}
          maxLength={SUPPORT_BODY_MAX}
          placeholder="Type a message…"
          className="max-h-36 min-h-11 flex-1 resize-y rounded-3xl border border-input bg-background px-4 py-2.5 text-sm"
        />
        <Button
          type="submit"
          disabled={pending}
          aria-label="Send reply"
          title="Send reply"
          className="h-11 w-11 shrink-0 rounded-full bg-emerald-600 p-0 text-white hover:bg-emerald-700"
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
      {closed && (
        <p className="text-sm text-muted-foreground">
          This ticket is closed — sending a reply will reopen it.
        </p>
      )}
      {pending && <p className="text-xs text-muted-foreground">Sending…</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
