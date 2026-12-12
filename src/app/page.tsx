import { isDatabaseConfigured } from "@/db";
import { getWorkspaceData } from "@/lib/queries";
import { SetupGuide } from "@/components/setup-guide";
import { TrackerShell } from "@/components/tracker-shell";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (!isDatabaseConfigured()) {
    return <SetupGuide errorMessage="DATABASE_URL is not configured yet." />;
  }

  try {
    const { stages, applications } = await getWorkspaceData();
    return (
      <TrackerShell
        initialStages={stages}
        initialApplications={applications}
      />
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not connect to PostgreSQL.";
    return <SetupGuide errorMessage={message} />;
  }
}
