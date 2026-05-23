import { db, meetingNotesTable, leadsTable, calendarIntegrationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { google } from "googleapis";
import type { Logger } from "pino";
import { decryptToken, encryptToken } from "./encryption";

function getBaseUrl(): string {
  const devDomain = process.env.REPLIT_DEV_DOMAIN;
  if (devDomain) return `https://${devDomain}`;
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) return `https://${domains.split(",")[0]}`;
  return "http://localhost:80";
}

export function getGoogleRedirectUri(): string {
  return `${getBaseUrl()}/api/auth/google/callback`;
}

export function getMicrosoftRedirectUri(): string {
  return `${getBaseUrl()}/api/auth/microsoft/callback`;
}

function createGoogleOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return new google.auth.OAuth2(clientId, clientSecret, getGoogleRedirectUri());
}

async function syncToGoogle(
  integration: { accessToken: string; refreshToken: string | null; tokenExpiresAt: string | null },
  meeting: { id: number; scheduledAt: string | null; duration: number | null; meetingDate: string; meetingType: string; meetingLink: string | null; location: string | null; outcome: string | null; googleEventId: string | null },
  lead: { fullName: string; organization: string },
  action: "create" | "update" | "delete",
  log?: Logger
): Promise<{ eventId: string | null; success: boolean }> {
  const oauth2Client = createGoogleOAuth2Client();
  if (!oauth2Client) return { eventId: null, success: false };

  oauth2Client.setCredentials({
    access_token: decryptToken(integration.accessToken),
    refresh_token: integration.refreshToken ? decryptToken(integration.refreshToken) : undefined,
    expiry_date: integration.tokenExpiresAt ? new Date(integration.tokenExpiresAt).getTime() : undefined,
  });

  const calendar = google.calendar({ version: "v3", auth: oauth2Client });

  const startTime = meeting.scheduledAt
    ? new Date(meeting.scheduledAt).toISOString()
    : `${meeting.meetingDate}T09:00:00Z`;
  const durationMs = (meeting.duration ?? 60) * 60 * 1000;
  const endTime = new Date(new Date(startTime).getTime() + durationMs).toISOString();

  const eventResource = {
    summary: `Meeting: ${lead.fullName} @ ${lead.organization}`,
    description: [
      `Lead: ${lead.fullName} (${lead.organization})`,
      meeting.meetingType ? `Type: ${meeting.meetingType}` : "",
      meeting.outcome ? `Outcome: ${meeting.outcome}` : "",
      meeting.meetingLink ? `Link: ${meeting.meetingLink}` : "",
    ].filter(Boolean).join("\n"),
    location: meeting.location ?? meeting.meetingLink ?? undefined,
    start: { dateTime: startTime, timeZone: "Asia/Riyadh" },
    end: { dateTime: endTime, timeZone: "Asia/Riyadh" },
  };

  try {
    if (action === "delete" && meeting.googleEventId) {
      await calendar.events.delete({ calendarId: "primary", eventId: meeting.googleEventId });
      return { eventId: null, success: true };
    }
    if (action === "update" && meeting.googleEventId) {
      const res = await calendar.events.update({
        calendarId: "primary",
        eventId: meeting.googleEventId,
        requestBody: eventResource,
      });
      return { eventId: res.data.id ?? meeting.googleEventId, success: true };
    }
    const res = await calendar.events.insert({ calendarId: "primary", requestBody: eventResource });
    return { eventId: res.data.id ?? null, success: true };
  } catch (err) {
    log?.warn({ err }, "Google calendar sync failed");
    return { eventId: meeting.googleEventId, success: false };
  }
}

async function syncToMicrosoft(
  integration: { accessToken: string; refreshToken: string | null; tokenExpiresAt: string | null; userId: number },
  meeting: { id: number; scheduledAt: string | null; duration: number | null; meetingDate: string; meetingType: string; meetingLink: string | null; location: string | null; outcome: string | null; microsoftEventId: string | null },
  lead: { fullName: string; organization: string },
  action: "create" | "update" | "delete",
  log?: Logger
): Promise<{ eventId: string | null; success: boolean }> {
  let accessToken = decryptToken(integration.accessToken);

  const expiresAt = integration.tokenExpiresAt ? new Date(integration.tokenExpiresAt).getTime() : 0;
  if (Date.now() >= expiresAt - 60000 && integration.refreshToken) {
    const clientId = process.env.MICROSOFT_CLIENT_ID;
    const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
    if (clientId && clientSecret) {
      try {
        const params = new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: "refresh_token",
          refresh_token: decryptToken(integration.refreshToken),
          scope: "https://graph.microsoft.com/Calendars.ReadWrite offline_access",
        });
        const resp = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: params.toString(),
        });
        if (resp.ok) {
          const data = await resp.json() as { access_token: string; expires_in: number; refresh_token?: string };
          accessToken = data.access_token;
          const newExpiry = new Date(Date.now() + data.expires_in * 1000).toISOString();
          await db.update(calendarIntegrationsTable)
            .set({
              accessToken: encryptToken(data.access_token),
              tokenExpiresAt: newExpiry,
              refreshToken: data.refresh_token ? encryptToken(data.refresh_token) : integration.refreshToken,
              updatedAt: new Date(),
            })
            .where(and(eq(calendarIntegrationsTable.userId, integration.userId), eq(calendarIntegrationsTable.provider, "microsoft")));
        }
      } catch (err) {
        log?.warn({ err }, "Microsoft token refresh failed");
      }
    }
  }

  const startTime = meeting.scheduledAt
    ? new Date(meeting.scheduledAt).toISOString()
    : `${meeting.meetingDate}T09:00:00`;
  const durationMs = (meeting.duration ?? 60) * 60 * 1000;
  const endTime = new Date(new Date(startTime).getTime() + durationMs).toISOString();

  const eventBody = {
    subject: `Meeting: ${lead.fullName} @ ${lead.organization}`,
    body: {
      contentType: "Text",
      content: [
        `Lead: ${lead.fullName} (${lead.organization})`,
        meeting.meetingType ? `Type: ${meeting.meetingType}` : "",
        meeting.outcome ? `Outcome: ${meeting.outcome}` : "",
        meeting.meetingLink ? `Link: ${meeting.meetingLink}` : "",
      ].filter(Boolean).join("\n"),
    },
    start: { dateTime: startTime, timeZone: "Arab Standard Time" },
    end: { dateTime: endTime, timeZone: "Arab Standard Time" },
    location: meeting.location ? { displayName: meeting.location } : undefined,
    onlineMeeting: meeting.meetingLink ? { joinUrl: meeting.meetingLink } : undefined,
  };

  const graphBase = "https://graph.microsoft.com/v1.0/me/events";
  const headers = { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" };

  try {
    if (action === "delete" && meeting.microsoftEventId) {
      await fetch(`${graphBase}/${meeting.microsoftEventId}`, { method: "DELETE", headers });
      return { eventId: null, success: true };
    }
    if (action === "update" && meeting.microsoftEventId) {
      const resp = await fetch(`${graphBase}/${meeting.microsoftEventId}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(eventBody),
      });
      if (!resp.ok) throw new Error(await resp.text());
      const data = await resp.json() as { id: string };
      return { eventId: data.id, success: true };
    }
    const resp = await fetch(graphBase, { method: "POST", headers, body: JSON.stringify(eventBody) });
    if (!resp.ok) throw new Error(await resp.text());
    const data = await resp.json() as { id: string };
    return { eventId: data.id, success: true };
  } catch (err) {
    log?.warn({ err }, "Microsoft calendar sync failed");
    return { eventId: meeting.microsoftEventId, success: false };
  }
}

export async function syncMeetingToCalendar(
  meetingId: number,
  userId: number,
  action: "create" | "update" | "delete" = "create",
  log?: Logger
): Promise<void> {
  const [meeting] = await db.select().from(meetingNotesTable).where(eq(meetingNotesTable.id, meetingId));
  if (!meeting) return;

  const [leadRow] = await db.select({ fullName: leadsTable.fullName, organization: leadsTable.organization })
    .from(leadsTable)
    .where(eq(leadsTable.id, meeting.leadId));
  if (!leadRow) return;

  const integrations = await db.select().from(calendarIntegrationsTable).where(eq(calendarIntegrationsTable.userId, userId));

  let googleEventId = meeting.googleEventId;
  let microsoftEventId = meeting.microsoftEventId;
  let anySuccess = false;
  let anyFail = false;

  const googleInt = integrations.find((i) => i.provider === "google");
  if (googleInt) {
    const r = await syncToGoogle(googleInt, meeting, leadRow, action, log);
    if (r.success) { googleEventId = r.eventId; anySuccess = true; }
    else anyFail = true;
  }

  const msInt = integrations.find((i) => i.provider === "microsoft");
  if (msInt) {
    const r = await syncToMicrosoft({ ...msInt, userId }, meeting, leadRow, action, log);
    if (r.success) { microsoftEventId = r.eventId; anySuccess = true; }
    else anyFail = true;
  }

  const syncStatus = integrations.length === 0 ? "none" : anyFail && !anySuccess ? "failed" : anySuccess ? "synced" : "none";

  await db.update(meetingNotesTable)
    .set({ googleEventId, microsoftEventId, calendarSyncStatus: syncStatus })
    .where(eq(meetingNotesTable.id, meetingId));
}
