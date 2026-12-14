import { requireRole } from "@/lib/auth/guards";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/page-header";
import { SettingsForm } from "./form";
import { admissionSettings } from "@/lib/admissions";
import { db } from "@/lib/db";
import { AdmissionSettingsForm } from "@/components/admissions/admin-forms";

// Settings are SUPER_ADMIN only.
export default async function SettingsPage() {
  await requireRole("SUPER_ADMIN");
  const settings = await getSettings();
  const admissions = await admissionSettings();
  const courses = await db.course.findMany({ select: { id: true, title: true, defaultFee: true, admissionPayment: true, admissionsOpen: true }, orderBy: { title: "asc" } });
  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage institute details, academic rules, and online admissions"
      />
      <div className="max-w-4xl space-y-8">
        <nav
          aria-label="Settings sections"
          className="sticky -top-4 z-30 -mx-4 flex gap-2 border-b border-border bg-background px-4 py-3 lg:-top-6 lg:-mx-6 lg:px-6"
        >
          <a href="#general" className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted">
            General
          </a>
          <a href="#public-admissions" className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted">
            Public Admissions
          </a>
        </nav>
        <div id="general" className="scroll-mt-20">
          <SettingsForm settings={settings} />
        </div>
        <div id="public-admissions" className="scroll-mt-20">
          <AdmissionSettingsForm settings={admissions} courses={courses.map(c => ({ ...c, batches: [] }))} />
        </div>
      </div>
    </>
  );
}
