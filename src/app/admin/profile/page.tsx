import Link from "next/link";
import { requireStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function AdminProfilePage() {
  const session = await requireStaff();
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { username: true, email: true, role: true, status: true },
  });
  if (!user) return null;

  const roleLabel = user.role
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");

  return (
    <>
      <PageHeader
        title="My Profile"
        description={roleLabel}
        action={
          <Button asChild variant="outline">
            <Link href="/admin/settings">Settings</Link>
          </Button>
        }
      />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{user.username}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          <Row label="Username" value={user.username} />
          <Row label="Email" value={user.email} />
          <Row label="Role" value={roleLabel} />
          <Row label="Status" value={user.status.charAt(0) + user.status.slice(1).toLowerCase()} />
        </CardContent>
      </Card>
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value || "—"}</span>
    </div>
  );
}
