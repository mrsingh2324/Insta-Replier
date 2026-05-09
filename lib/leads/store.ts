import { appendLeadRow } from "@/lib/integrations/sheets";
import { syncLeadToHubspot } from "@/lib/integrations/hubspot";
import { prisma } from "@/lib/db/prisma";

export async function syncLeadToExternals(leadId: string) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: { business: true }
  });
  if (!lead) return;

  const tasks: Promise<unknown>[] = [syncLeadToHubspot(leadId)];

  if (lead.business.sheetId) {
    tasks.push(
      appendLeadRow(lead.business.sheetId, lead)
        .then((rowId) =>
          prisma.lead.update({
            where: { id: lead.id },
            data: {
              sheetsRowId: typeof rowId === "string" ? rowId : lead.sheetsRowId,
              sheetsSyncedAt: rowId ? new Date() : lead.sheetsSyncedAt,
              sheetsSyncError: rowId ? null : lead.sheetsSyncError
            }
          })
        )
        .catch((error) =>
          prisma.lead.update({
            where: { id: lead.id },
            data: {
              sheetsSyncError:
                error instanceof Error ? error.message.slice(0, 1000) : "Google Sheets sync failed"
            }
          })
        )
    );
  }

  await Promise.allSettled(tasks);
}
