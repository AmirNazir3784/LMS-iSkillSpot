// Shared detection for "database unreachable" failures (e.g. Supabase
// pooler down / project paused) so forms can show a clear message
// instead of a generic failure. Kept out of the "use server" action
// files, which may only export async functions.
export const DB_UNREACHABLE_MESSAGE =
  "Database is unreachable right now. Your entries are kept — check the database connection and save again.";

export function isDatabaseUnreachable(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const code = (e as { code?: unknown }).code;
  if (code === "P1001" || code === "P1002" || code === "P1008" || code === "P1017") return true;
  const message = e instanceof Error ? e.message : "";
  return /can't reach database server|could not connect to.*database|connection.*timed out/i.test(message);
}
