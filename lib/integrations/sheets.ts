import { google } from "googleapis";

function getAuth() {
  const json = JSON.parse(
    Buffer.from(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!, "base64").toString("utf-8")
  );
  return new google.auth.GoogleAuth({
    credentials: json,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"]
  });
}

export async function verifySheetAccess(sheetId: string) {
  if (process.env.ENABLE_SHEETS !== "true") {
    return { ok: false, error: "Google Sheets sync is disabled." };
  }

  try {
    const auth = getAuth();
    const sheets = google.sheets({ version: "v4", auth });
    await sheets.spreadsheets.get({ spreadsheetId: sheetId, fields: "spreadsheetId" });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unable to access Google Sheet."
    };
  }
}

export async function appendLeadRow(sheetId: string, lead: any) {
  if (process.env.ENABLE_SHEETS !== "true") return null;

  const auth = getAuth();
  const sheets = google.sheets({ version: "v4", auth });

  const result = await sheets.spreadsheets.values.append({
    spreadsheetId: sheetId,
    range: "Sheet1!A:G",
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [
        [
          new Date().toISOString(),
          lead.name ?? "",
          lead.phone ?? "",
          lead.serviceInterest ?? "",
          lead.status,
          lead.instagramHandle ?? "",
          `${process.env.NEXTAUTH_URL}/dashboard/conversations/${lead.conversationId}`
        ]
      ]
    }
  });

  return result.data.updates?.updatedRange ?? null;
}
