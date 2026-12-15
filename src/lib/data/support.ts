import type { Prisma, Role, SupportCategory, SupportTicketStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { getSetting } from "@/lib/settings";
import { whatsAppLink } from "@/lib/support";

/**
 * Help & Support — read side. Every function re-checks ownership/scope
 * itself (same convention as src/lib/data/assignments.ts): student reads
 * are always constrained to the caller's own Student row, so a page can
 * 404 instead of leaking another student's ticket.
 */

// ---------------------------------------------------------------------------
// Contact info (admin Settings -> student Help page / Profile card)
// ---------------------------------------------------------------------------

export interface SupportContact {
  email: string;
  whatsapp: string;
  whatsappLink: string | null;
}

export async function getSupportContact(): Promise<SupportContact> {
  const [email, whatsapp] = await Promise.all([
    getSetting("supportEmail"),
    getSetting("supportWhatsApp"),
  ]);
  return { email: email.trim(), whatsapp: whatsapp.trim(), whatsappLink: whatsAppLink(whatsapp) };
}

// ---------------------------------------------------------------------------
// Student reads
// ---------------------------------------------------------------------------

export interface MyTicketItem {
  id: string;
  subject: string;
  category: SupportCategory;
  status: SupportTicketStatus;
  lastMessageAt: Date;
  createdAt: Date;
  messageCount: number;
  lastMessagePreview: string | null;
  /** Staff replies the student has not opened yet (chat-list badge). */
  unreadCount: number;
}

export async function getMyTickets(studentId: string): Promise<MyTicketItem[]> {
  const student = await db.student.findUnique({ where: { id: studentId }, select: { userId: true } });
  const rows = await db.supportTicket.findMany({
    where: { studentId },
    orderBy: { lastMessageAt: "desc" },
    include: {
      _count: { select: { messages: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true } },
    },
  });
  // Unread = staff messages with readAt still null, counted per ticket.
  const unread = student
    ? await db.supportMessage.groupBy({
        by: ["ticketId"],
        where: {
          ticketId: { in: rows.map((t) => t.id) },
          authorId: { not: student.userId },
          readAt: null,
        },
        _count: { _all: true },
      })
    : [];
  const unreadByTicket = new Map(unread.map((u) => [u.ticketId, u._count._all]));
  return rows.map((t) => ({
    id: t.id,
    subject: t.subject,
    category: t.category,
    status: t.status,
    lastMessageAt: t.lastMessageAt,
    createdAt: t.createdAt,
    messageCount: t._count.messages,
    lastMessagePreview: t.messages[0]?.body ?? null,
    unreadCount: unreadByTicket.get(t.id) ?? 0,
  }));
}

// ---------------------------------------------------------------------------
// Thread reads (shared shape for both portals)
// ---------------------------------------------------------------------------

export interface SupportThreadMessage {
  id: string;
  body: string;
  createdAt: Date;
  authorId: string;
  authorRole: Role;
  authorName: string;
  /** When the other side opened the ticket (blue ticks); null = unread. */
  readAt: Date | null;
  /** "student" = the ticket owner; "staff" = an admin/super admin. */
  side: "student" | "staff";
}

export interface SupportThread {
  id: string;
  subject: string;
  category: SupportCategory;
  status: SupportTicketStatus;
  createdAt: Date;
  lastMessageAt: Date;
  student: {
    id: string;
    fullName: string;
    studentCode: string;
    email: string | null;
    phone: string | null;
    whatsapp: string | null;
  };
  messages: SupportThreadMessage[];
}

const threadInclude = {
  student: {
    select: { id: true, fullName: true, studentId: true, email: true, phone: true, whatsapp: true, userId: true },
  },
  messages: {
    orderBy: { createdAt: "asc" as const },
    include: { author: { select: { id: true, username: true, role: true } } },
  },
};

type ThreadRow = Prisma.SupportTicketGetPayload<{ include: typeof threadInclude }>;

function toThread(t: ThreadRow): SupportThread {
  return {
    id: t.id,
    subject: t.subject,
    category: t.category,
    status: t.status,
    createdAt: t.createdAt,
    lastMessageAt: t.lastMessageAt,
    student: {
      id: t.student.id,
      fullName: t.student.fullName,
      studentCode: t.student.studentId,
      email: t.student.email,
      phone: t.student.phone,
      whatsapp: t.student.whatsapp,
    },
    messages: t.messages.map((m) => {
      const fromStudent = m.authorId === t.student.userId;
      return {
        id: m.id,
        body: m.body,
        createdAt: m.createdAt,
        authorId: m.authorId,
        authorRole: m.author.role,
        authorName: fromStudent ? t.student.fullName : m.author.username,
        readAt: m.readAt,
        side: fromStudent ? ("student" as const) : ("staff" as const),
      };
    }),
  };
}

/**
 * Mark the other side's messages read (blue ticks) when a ticket is
 * opened. Best-effort: a failure (e.g. migration not applied yet) must
 * never break the ticket page.
 */
async function markThreadRead(ticketId: string, authorWhere: { authorId: string } | { authorId: { not: string } }) {
  try {
    await db.supportMessage.updateMany({
      where: { ticketId, readAt: null, ...authorWhere },
      data: { readAt: new Date() },
    });
  } catch (e) {
    console.error("[support] mark-read failed", e);
  }
}

/** Student thread read — returns null for another student's ticket. */
export async function getMyTicketThread(studentId: string, ticketId: string): Promise<SupportThread | null> {
  const t = await db.supportTicket.findFirst({ where: { id: ticketId, studentId }, include: threadInclude });
  if (!t) return null;
  // Student opened it: staff replies are now read.
  await markThreadRead(ticketId, { authorId: { not: t.student.userId } });
  return toThread(t);
}

/** Admin thread read — any ticket. Opening marks student messages read. */
export async function getTicketThreadForAdmin(ticketId: string): Promise<SupportThread | null> {
  const t = await db.supportTicket.findFirst({ where: { id: ticketId }, include: threadInclude });
  if (!t) return null;
  await markThreadRead(ticketId, { authorId: t.student.userId });
  return toThread(t);
}

// ---------------------------------------------------------------------------
// Admin inbox
// ---------------------------------------------------------------------------

export interface SupportInboxItem {
  id: string;
  subject: string;
  category: SupportCategory;
  status: SupportTicketStatus;
  lastMessageAt: Date;
  studentName: string;
  studentCode: string;
  messageCount: number;
  lastMessagePreview: string | null;
}

const SUPPORT_PAGE_SIZE = 30;

export async function getSupportInbox(
  status?: SupportTicketStatus,
  options?: { q?: string; page?: number }
): Promise<{ items: SupportInboxItem[]; total: number; page: number; pageSize: number }> {
  const q = options?.q?.trim().slice(0, 120) || "";
  const where: Prisma.SupportTicketWhereInput = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { subject: { contains: q, mode: "insensitive" } },
            { student: { fullName: { contains: q, mode: "insensitive" } } },
            { student: { studentId: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const total = await db.supportTicket.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / SUPPORT_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(options?.page || 1)), totalPages);

  const rows = await db.supportTicket.findMany({
    where,
    orderBy: { lastMessageAt: "desc" },
    skip: (page - 1) * SUPPORT_PAGE_SIZE,
    take: SUPPORT_PAGE_SIZE,
    include: {
      student: { select: { fullName: true, studentId: true } },
      _count: { select: { messages: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true } },
    },
  });
  return {
    items: rows.map((t) => ({
      id: t.id,
      subject: t.subject,
      category: t.category,
      status: t.status,
      lastMessageAt: t.lastMessageAt,
      studentName: t.student.fullName,
      studentCode: t.student.studentId,
      messageCount: t._count.messages,
      lastMessagePreview: t.messages[0]?.body ?? null,
    })),
    total,
    page,
    pageSize: SUPPORT_PAGE_SIZE,
  };
}

export async function getSupportStatusCounts(): Promise<{ ALL: number; OPEN: number; ANSWERED: number; CLOSED: number }> {
  const grouped = await db.supportTicket.groupBy({ by: ["status"], _count: { _all: true } });
  const counts = { ALL: 0, OPEN: 0, ANSWERED: 0, CLOSED: 0 };
  for (const g of grouped) {
    counts[g.status] = g._count._all;
    counts.ALL += g._count._all;
  }
  return counts;
}
