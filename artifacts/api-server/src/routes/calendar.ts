import { Router } from "express";
import { db, calendarIntegrationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { google } from "googleapis";
import { requireAuth } from "../lib/auth";
import { getGoogleRedirectUri, getMicrosoftRedirectUri } from "../lib/calendar-sync";
import { encryptToken, createOAuthNonce, consumeOAuthNonce } from "../lib/encryption";

const router = Router();

function getGoogleOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  return new google.auth.OAuth2(clientId, clientSecret, getGoogleRedirectUri());
}

function getFrontendBase(): string {
  const devDomain = process.env.REPLIT_DEV_DOMAIN;
  if (devDomain) return `https://${devDomain}`;
  const domains = process.env.REPLIT_DOMAINS;
  if (domains) return `https://${domains.split(",")[0]}`;
  return "http://localhost:80";
}

router.get("/auth/google/connect", requireAuth, (req, res): void => {
  const oauth2Client = getGoogleOAuth2Client();
  if (!oauth2Client) {
    res.status(503).json({ error: "Google Calendar integration not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET." });
    return;
  }
  const nonce = createOAuthNonce(req.user!.id);
  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://www.googleapis.com/auth/calendar.events", "https://www.googleapis.com/auth/userinfo.email"],
    state: nonce,
  });
  res.redirect(url);
});

router.get("/auth/google/callback", async (req, res): Promise<void> => {
  const { code, state, error } = req.query as { code?: string; state?: string; error?: string };
  const frontendBase = getFrontendBase();

  if (error || !code || !state) {
    res.redirect(`${frontendBase}/settings?calendar_error=google`);
    return;
  }

  const userId = consumeOAuthNonce(state);
  if (!userId) {
    res.redirect(`${frontendBase}/settings?calendar_error=google`);
    return;
  }

  const oauth2Client = getGoogleOAuth2Client();
  if (!oauth2Client) {
    res.redirect(`${frontendBase}/settings?calendar_error=google`);
    return;
  }

  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data: userInfo } = await oauth2.userinfo.get();

    await db.delete(calendarIntegrationsTable)
      .where(and(eq(calendarIntegrationsTable.userId, userId), eq(calendarIntegrationsTable.provider, "google")));

    await db.insert(calendarIntegrationsTable).values({
      userId,
      provider: "google",
      accessToken: encryptToken(tokens.access_token ?? ""),
      refreshToken: tokens.refresh_token ? encryptToken(tokens.refresh_token) : null,
      tokenExpiresAt: tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : null,
      email: userInfo.email ?? null,
    });

    res.redirect(`${frontendBase}/settings?calendar_connected=google`);
  } catch {
    res.redirect(`${frontendBase}/settings?calendar_error=google`);
  }
});

router.get("/auth/microsoft/connect", requireAuth, (req, res): void => {
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  if (!clientId) {
    res.status(503).json({ error: "Microsoft 365 integration not configured. Set MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET." });
    return;
  }
  const nonce = createOAuthNonce(req.user!.id);
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: getMicrosoftRedirectUri(),
    scope: "https://graph.microsoft.com/Calendars.ReadWrite https://graph.microsoft.com/User.Read offline_access",
    response_mode: "query",
    state: nonce,
  });
  res.redirect(`https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params}`);
});

router.get("/auth/microsoft/callback", async (req, res): Promise<void> => {
  const { code, state, error } = req.query as { code?: string; state?: string; error?: string };
  const frontendBase = getFrontendBase();

  if (error || !code || !state) {
    res.redirect(`${frontendBase}/settings?calendar_error=microsoft`);
    return;
  }

  const userId = consumeOAuthNonce(state);
  if (!userId) {
    res.redirect(`${frontendBase}/settings?calendar_error=microsoft`);
    return;
  }

  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    res.redirect(`${frontendBase}/settings?calendar_error=microsoft`);
    return;
  }

  try {
    const tokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
      redirect_uri: getMicrosoftRedirectUri(),
      scope: "https://graph.microsoft.com/Calendars.ReadWrite https://graph.microsoft.com/User.Read offline_access",
    });

    const tokenResp = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenParams.toString(),
    });
    if (!tokenResp.ok) throw new Error("Token exchange failed");
    const tokenData = await tokenResp.json() as { access_token: string; refresh_token?: string; expires_in: number };

    const meResp = await fetch("https://graph.microsoft.com/v1.0/me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const meData = meResp.ok ? await meResp.json() as { mail?: string; userPrincipalName?: string } : {};

    await db.delete(calendarIntegrationsTable)
      .where(and(eq(calendarIntegrationsTable.userId, userId), eq(calendarIntegrationsTable.provider, "microsoft")));

    await db.insert(calendarIntegrationsTable).values({
      userId,
      provider: "microsoft",
      accessToken: encryptToken(tokenData.access_token),
      refreshToken: tokenData.refresh_token ? encryptToken(tokenData.refresh_token) : null,
      tokenExpiresAt: new Date(Date.now() + tokenData.expires_in * 1000).toISOString(),
      email: meData.mail ?? meData.userPrincipalName ?? null,
    });

    res.redirect(`${frontendBase}/settings?calendar_connected=microsoft`);
  } catch {
    res.redirect(`${frontendBase}/settings?calendar_error=microsoft`);
  }
});

router.get("/integrations/calendar/setup-info", requireAuth, (req, res): void => {
  res.json({
    googleRedirectUri: getGoogleRedirectUri(),
    microsoftRedirectUri: getMicrosoftRedirectUri(),
    googleConfigured: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    microsoftConfigured: !!(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET),
  });
});

router.get("/integrations/calendar", requireAuth, async (req, res): Promise<void> => {
  const integrations = await db.select().from(calendarIntegrationsTable)
    .where(eq(calendarIntegrationsTable.userId, req.user!.id));

  const result = [
    {
      provider: "google" as const,
      connected: integrations.some((i) => i.provider === "google"),
      email: integrations.find((i) => i.provider === "google")?.email ?? null,
    },
    {
      provider: "microsoft" as const,
      connected: integrations.some((i) => i.provider === "microsoft"),
      email: integrations.find((i) => i.provider === "microsoft")?.email ?? null,
    },
  ];

  res.json(result);
});

router.delete("/integrations/calendar/:provider", requireAuth, async (req, res): Promise<void> => {
  const { provider } = req.params;
  if (provider !== "google" && provider !== "microsoft") {
    res.status(400).json({ error: "Invalid provider" });
    return;
  }
  await db.delete(calendarIntegrationsTable)
    .where(and(eq(calendarIntegrationsTable.userId, req.user!.id), eq(calendarIntegrationsTable.provider, provider)));
  res.json({ message: `${provider} calendar disconnected` });
});

export default router;
