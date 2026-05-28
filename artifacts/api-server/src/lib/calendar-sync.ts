import { db, meetingNotesTable, leadsTable, calendarIntegrationsTable } from "@workspace/db";
import { eq, and, or, isNotNull } from "drizzle-orm";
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

export function getCalendarWebhookBase(): string {
  return getBaseUrl();
}

function createGoogleOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return new google.auth.OAuth2(clientId, clientSecret, getGoogleRedirectUri());
}

// In-memory tracking of active webhook channels (survives process lifetime, polling covers restarts)
const googleWebhookChannels = new Map<number, { channelId: string; resourceId: string; expiresAt: number }>();
const microsoftSubscriptions = new Map<number, { subscriptionId: string; expiresAt: number }>();

// ─── Google token refresh helper ─────────────────────────────────────────────

async function getGoogleAccessToken(
  integration: { accessToken: string; refreshToken: string | null; tokenExpiresAt: string | null; userId: number },
  log?: Logger
): Promise<string | null> {
  let accessToken = decryptToken(integration.accessToken);
  const expiresAt = integration.tokenExpiresAt ? new Date(integration.tokenExpiresAt).getTime() : 0;

  if (Date.now() >= expiresAt - 60000 && integration.refreshToken) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (clientId && clientSecret) {
      try {
        const params = new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: "refresh_token",
          refresh_token: decryptToken(integration.refreshToken),
        });
        const resp = await fetch("https://oauth2.googleapis.com/token", {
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
            .where(and(eq(calendarIntegrationsTable.userId, integration.userId), eq(calendarIntegrationsTable.provider, "google")));
        } else {
          const errText = await resp.text();
          log?.warn({ userId: integration.userId, status: resp.status, err: errText }, "Google token refresh failed");
          return null;
        }
      } catch (err) {
        log?.warn({ err, userId: integration.userId }, "Google token refresh failed");
        return null;
      }
    }
  }

  return accessToken;
}

// ─── Microsoft token refresh helper ──────────────────────────────────────────

async function getMicrosoftAccessToken(
  integration: { accessToken: string; refreshToken: string | null; tokenExpiresAt: string | null; userId: number },
  log?: Logger
): Promise<string | null> {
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

  return accessToken;
}

// ─── Pull helpers (check current state of a remote event) ────────────────────

interface EventState {
  exists: boolean;
  cancelled: boolean;
  startDateTime?: string;
}

async function pullGoogleEvent(
  oauth2Client: InstanceType<typeof google.auth.OAuth2>,
  eventId: string
): Promise<EventState | null> {
  const calendar = google.calendar({ version: "v3", auth: oauth2Client });
  try {
    const res = await calendar.events.get({ calendarId: "primary", eventId });
    const event = res.data;
    return {
      exists: true,
      cancelled: event.status === "cancelled",
      startDateTime: event.start?.dateTime ?? event.start?.date ?? undefined,
    };
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code: unknown }).code === 404) {
      return { exists: false, cancelled: true };
    }
    return null;
  }
}

async function pullMicrosoftEvent(
  accessToken: string,
  eventId: string
): Promise<EventState | null> {
  try {
    const resp = await fetch(`https://graph.microsoft.com/v1.0/me/events/${encodeURIComponent(eventId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (resp.status === 404) return { exists: false, cancelled: true };
    if (!resp.ok) return null;
    const event = await resp.json() as { isCancelled?: boolean; start?: { dateTime?: string } };
    return {
      exists: true,
      cancelled: event.isCancelled === true,
      startDateTime: event.start?.dateTime ?? undefined,
    };
  } catch {
    return null;
  }
}

// ─── Poll: pull calendar changes for a single user ───────────────────────────

export async function pollCalendarChangesForUser(
  userId: number,
  log?: Logger
): Promise<{ updated: number; cancelled: number }> {
  const meetings = await db.select().from(meetingNotesTable)
    .where(
      and(
        eq(meetingNotesTable.createdById, userId),
        or(
          isNotNull(meetingNotesTable.googleEventId),
          isNotNull(meetingNotesTable.microsoftEventId)
        )
      )
    );

  const syncedMeetings = meetings.filter(
    (m) => m.status !== "cancelled" && (m.googleEventId || m.microsoftEventId)
  );
  if (syncedMeetings.length === 0) return { updated: 0, cancelled: 0 };

  const integrations = await db.select().from(calendarIntegrationsTable)
    .where(eq(calendarIntegrationsTable.userId, userId));

  const googleInt = integrations.find((i) => i.provider === "google");
  const msInt = integrations.find((i) => i.provider === "microsoft");

  // Build Google oauth client
  const oauth2Client = googleInt ? createGoogleOAuth2Client() : null;
  if (oauth2Client && googleInt) {
    oauth2Client.setCredentials({
      access_token: decryptToken(googleInt.accessToken),
      refresh_token: googleInt.refreshToken ? decryptToken(googleInt.refreshToken) : undefined,
      expiry_date: googleInt.tokenExpiresAt ? new Date(googleInt.tokenExpiresAt).getTime() : undefined,
    });
  }

  // Get Microsoft access token (with refresh)
  const msAccessToken = msInt ? await getMicrosoftAccessToken({ ...msInt, userId }, log) : null;

  let updated = 0;
  let cancelled = 0;

  for (const meeting of syncedMeetings) {
    let newStatus: string | undefined;
    let newScheduledAt: string | undefined;
    let syncStatus = meeting.calendarSyncStatus;

    // ── Google ───────────────────────────────────────────────
    if (meeting.googleEventId && oauth2Client) {
      const state = await pullGoogleEvent(oauth2Client, meeting.googleEventId);
      if (state !== null) {
        if (!state.exists || state.cancelled) {
          newStatus = "cancelled";
          syncStatus = "synced";
          cancelled++;
        } else if (state.startDateTime && state.startDateTime !== meeting.scheduledAt) {
          newScheduledAt = state.startDateTime;
          syncStatus = "synced";
          updated++;
        }
      }
    }

    // ── Microsoft (only if Google didn't already cancel) ────
    if (meeting.microsoftEventId && msAccessToken && newStatus !== "cancelled") {
      const state = await pullMicrosoftEvent(msAccessToken, meeting.microsoftEventId);
      if (state !== null) {
        if (!state.exists || state.cancelled) {
          newStatus = "cancelled";
          syncStatus = "synced";
          cancelled++;
        } else if (state.startDateTime && state.startDateTime !== meeting.scheduledAt) {
          newScheduledAt = state.startDateTime;
          syncStatus = "synced";
          updated++;
        }
      }
    }

    if (newStatus !== undefined || newScheduledAt !== undefined) {
      await db.update(meetingNotesTable)
        .set({
          ...(newStatus !== undefined ? { status: newStatus } : {}),
          ...(newScheduledAt !== undefined ? { scheduledAt: newScheduledAt } : {}),
          calendarSyncStatus: syncStatus,
        })
        .where(eq(meetingNotesTable.id, meeting.id));
      log?.info({ meetingId: meeting.id, newStatus, newScheduledAt }, "Meeting updated from calendar pull");
    }
  }

  return { updated, cancelled };
}

// ─── Poll all users with calendar integrations ───────────────────────────────

export async function pollAllCalendarChanges(log?: Logger): Promise<void> {
  let integrations: { userId: number }[];
  try {
    integrations = await db.select({ userId: calendarIntegrationsTable.userId })
      .from(calendarIntegrationsTable);
  } catch (err) {
    log?.warn({ err }, "Calendar poll: failed to query integrations");
    return;
  }

  const userIds = [...new Set(integrations.map((i) => i.userId))];
  for (const userId of userIds) {
    try {
      const result = await pollCalendarChangesForUser(userId, log);
      if (result.updated > 0 || result.cancelled > 0) {
        log?.info({ userId, ...result }, "Calendar poll: meetings updated");
      }
    } catch (err) {
      log?.warn({ err, userId }, "Calendar poll failed for user");
    }
  }
}

// ─── Google push-notification webhook registration ───────────────────────────

export async function setupGoogleWebhookForUser(userId: number, log?: Logger): Promise<void> {
  const [integration] = await db.select().from(calendarIntegrationsTable)
    .where(and(eq(calendarIntegrationsTable.userId, userId), eq(calendarIntegrationsTable.provider, "google")));
  if (!integration) return;

  const oauth2Client = createGoogleOAuth2Client();
  if (!oauth2Client) return;

  oauth2Client.setCredentials({
    access_token: decryptToken(integration.accessToken),
    refresh_token: integration.refreshToken ? decryptToken(integration.refreshToken) : undefined,
    expiry_date: integration.tokenExpiresAt ? new Date(integration.tokenExpiresAt).getTime() : undefined,
  });

  const calendar = google.calendar({ version: "v3", auth: oauth2Client });
  const channelId = `lcc-${userId}-${Date.now()}`;
  const webhookUrl = `${getCalendarWebhookBase()}/api/auth/google/webhook`;

  try {
    const res = await calendar.events.watch({
      calendarId: "primary",
      requestBody: {
        id: channelId,
        type: "web_hook",
        address: webhookUrl,
        token: `user-${userId}`,
        expiration: String(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const expiresAt = res.data.expiration
      ? Number(res.data.expiration)
      : Date.now() + 7 * 24 * 60 * 60 * 1000;

    googleWebhookChannels.set(userId, {
      channelId,
      resourceId: res.data.resourceId ?? "",
      expiresAt,
    });
    log?.info({ userId, channelId }, "Google calendar webhook registered");
  } catch (err) {
    log?.warn({ err, userId }, "Failed to register Google calendar webhook (push notifications unavailable, polling active)");
  }
}

// ─── Microsoft Graph subscription registration ───────────────────────────────

export async function setupMicrosoftSubscriptionForUser(userId: number, log?: Logger): Promise<void> {
  const [integration] = await db.select().from(calendarIntegrationsTable)
    .where(and(eq(calendarIntegrationsTable.userId, userId), eq(calendarIntegrationsTable.provider, "microsoft")));
  if (!integration) return;

  const accessToken = await getMicrosoftAccessToken({ ...integration, userId }, log);
  if (!accessToken) return;

  const webhookUrl = `${getCalendarWebhookBase()}/api/auth/microsoft/webhook`;
  // MS Graph subscriptions last max 3 days for calendar resources
  const expirationDateTime = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const resp = await fetch("https://graph.microsoft.com/v1.0/subscriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        changeType: "created,updated,deleted",
        notificationUrl: webhookUrl,
        resource: "me/events",
        expirationDateTime,
        clientState: `lcc-${userId}`,
      }),
    });

    if (resp.ok) {
      const data = await resp.json() as { id: string; expirationDateTime: string };
      microsoftSubscriptions.set(userId, {
        subscriptionId: data.id,
        expiresAt: new Date(data.expirationDateTime).getTime(),
      });
      log?.info({ userId, subscriptionId: data.id }, "Microsoft calendar subscription registered");
    } else {
      const errText = await resp.text();
      log?.warn({ userId, status: resp.status, err: errText }, "Failed to register Microsoft calendar subscription (polling active)");
    }
  } catch (err) {
    log?.warn({ err, userId }, "Failed to register Microsoft calendar subscription (polling active)");
  }
}

// ─── Refresh expiring webhook channels ───────────────────────────────────────

export async function refreshExpiringWebhooks(log?: Logger): Promise<void> {
  const now = Date.now();
  const renewThreshold = 24 * 60 * 60 * 1000; // renew if expiring within 24 hours

  for (const [userId, channel] of googleWebhookChannels.entries()) {
    if (channel.expiresAt - now < renewThreshold) {
      googleWebhookChannels.delete(userId);
      await setupGoogleWebhookForUser(userId, log);
    }
  }

  for (const [userId, sub] of microsoftSubscriptions.entries()) {
    if (sub.expiresAt - now < renewThreshold) {
      microsoftSubscriptions.delete(userId);
      await setupMicrosoftSubscriptionForUser(userId, log);
    }
  }
}

// ─── Push/sync to calendar (existing, unchanged) ─────────────────────────────

async function syncToGoogle(
  integration: { accessToken: string; refreshToken: string | null; tokenExpiresAt: string | null; userId: number },
  meeting: { id: number; scheduledAt: string | null; duration: number | null; meetingDate: string; meetingType: string; meetingLink: string | null; location: string | null; outcome: string | null; googleEventId: string | null },
  lead: { fullName: string; organization: string },
  action: "create" | "update" | "delete",
  log?: Logger
): Promise<{ eventId: string | null; success: boolean; refreshFailed?: boolean }> {
  const oauth2Client = createGoogleOAuth2Client();
  if (!oauth2Client) return { eventId: null, success: false };

  const accessToken = await getGoogleAccessToken(integration, log);
  if (!accessToken) {
    return { eventId: meeting.googleEventId, success: false, refreshFailed: true };
  }

  oauth2Client.setCredentials({
    access_token: accessToken,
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
  const accessToken = await getMicrosoftAccessToken(integration, log);
  if (!accessToken) return { eventId: meeting.microsoftEventId, success: false };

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
  let googleRefreshFailed = false;

  const googleInt = integrations.find((i) => i.provider === "google");
  if (googleInt) {
    const r = await syncToGoogle(googleInt, meeting, leadRow, action, log);
    if (r.success) { googleEventId = r.eventId; anySuccess = true; }
    else {
      anyFail = true;
      if (r.refreshFailed) googleRefreshFailed = true;
    }
  }

  const msInt = integrations.find((i) => i.provider === "microsoft");
  if (msInt) {
    const r = await syncToMicrosoft({ ...msInt, userId }, meeting, leadRow, action, log);
    if (r.success) { microsoftEventId = r.eventId; anySuccess = true; }
    else anyFail = true;
  }

  // A token refresh failure is always "failed" — it cannot be masked by another provider succeeding
  const syncStatus = integrations.length === 0
    ? "none"
    : googleRefreshFailed
      ? "failed"
      : anyFail && !anySuccess
        ? "failed"
        : anySuccess
          ? "synced"
          : "none";

  await db.update(meetingNotesTable)
    .set({ googleEventId, microsoftEventId, calendarSyncStatus: syncStatus })
    .where(eq(meetingNotesTable.id, meetingId));
}
