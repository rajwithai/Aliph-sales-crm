import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { customFetch } from "@workspace/api-client-react";
import {
  useGetCalendarStatus,
  useDisconnectCalendar,
  useGetCalendarSetupInfo,
} from "@workspace/api-client-react";
import {
  Eye, EyeOff, KeyRound, User, Calendar, CheckCircle2, XCircle,
  ExternalLink, Loader2, ChevronDown, ChevronUp, Copy, Check,
  AlertTriangle, Settings2,
} from "lucide-react";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={copy}
      className="ml-2 p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
      title="Copy to clipboard"
    >
      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

function SetupGuide({
  provider,
  redirectUri,
}: {
  provider: "google" | "microsoft";
  redirectUri: string;
}) {
  const [open, setOpen] = useState(false);

  const googleSteps = [
    { title: "Go to Google Cloud Console", detail: "Visit console.cloud.google.com and create a new project (or select an existing one)." },
    { title: "Enable the Google Calendar API", detail: 'Navigate to "APIs & Services → Library", search for "Google Calendar API", and click Enable.' },
    { title: "Create OAuth 2.0 credentials", detail: 'Go to "APIs & Services → Credentials → Create Credentials → OAuth client ID". Set Application type to "Web application".' },
    { title: "Add the redirect URI", detail: `Under "Authorized redirect URIs", add exactly:` },
    { title: "Copy Client ID and Secret", detail: "After saving, copy the Client ID and Client Secret — you'll need to add them as secrets in this Replit project." },
  ];

  const microsoftSteps = [
    { title: "Open Azure Portal", detail: "Visit portal.azure.com and navigate to Azure Active Directory → App registrations → New registration." },
    { title: "Register the app", detail: 'Give it a name (e.g. "Aliph LCC"). Under Supported account types, choose "Accounts in any organizational directory and personal Microsoft accounts".' },
    { title: "Add the redirect URI", detail: `Under "Redirect URIs", select "Web" and add exactly:` },
    { title: "Add Calendar permission", detail: 'Go to "API permissions → Add a permission → Microsoft Graph → Delegated permissions". Add Calendars.ReadWrite and User.Read.' },
    { title: "Create a Client Secret", detail: 'Go to "Certificates & secrets → New client secret". Set an expiry and copy the value immediately — it won\'t be shown again.' },
    { title: "Copy Application (Client) ID and Secret", detail: "Copy the Application (Client) ID from the Overview page and the secret value you just created." },
  ];

  const steps = provider === "google" ? googleSteps : microsoftSteps;
  const label = provider === "google" ? "Google Cloud Console" : "Azure Portal";
  const url = provider === "google" ? "https://console.cloud.google.com" : "https://portal.azure.com";

  return (
    <div className="mt-3 border border-border/60 rounded-lg overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <span className="flex items-center gap-2">
          <Settings2 className="w-3.5 h-3.5" />
          Setup instructions
        </span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 bg-muted/10 border-t border-border/40">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline mt-3"
          >
            <ExternalLink className="w-3 h-3" /> Open {label}
          </a>
          <ol className="space-y-3">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/20 text-primary text-[10px] font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                <div>
                  <p className="text-xs font-medium text-foreground">{step.title}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{step.detail}</p>
                  {(i === 3 && provider === "google") || (i === 2 && provider === "microsoft") ? (
                    <div className="mt-1.5 flex items-center bg-muted/50 border border-border rounded px-2.5 py-1.5">
                      <code className="text-[11px] text-cyan-400 font-mono break-all">{redirectUri}</code>
                      <CopyButton value={redirectUri} />
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-md p-3">
            <p className="text-[11px] text-amber-400 font-medium flex items-center gap-1.5">
              <AlertTriangle className="w-3 h-3 flex-shrink-0" />
              After registration, add your credentials as secrets in the Replit Secrets panel:
            </p>
            <div className="mt-1.5 space-y-1">
              {provider === "google" ? (
                <>
                  <code className="block text-[11px] text-muted-foreground font-mono">GOOGLE_CLIENT_ID = &lt;your-client-id&gt;</code>
                  <code className="block text-[11px] text-muted-foreground font-mono">GOOGLE_CLIENT_SECRET = &lt;your-client-secret&gt;</code>
                </>
              ) : (
                <>
                  <code className="block text-[11px] text-muted-foreground font-mono">MICROSOFT_CLIENT_ID = &lt;your-client-id&gt;</code>
                  <code className="block text-[11px] text-muted-foreground font-mono">MICROSOFT_CLIENT_SECRET = &lt;your-client-secret&gt;</code>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CalendarIntegrations() {
  const { toast } = useToast();
  const { data: integrations = [], refetch } = useGetCalendarStatus();
  const { data: setupInfo } = useGetCalendarSetupInfo();
  const disconnect = useDisconnectCalendar();

  const google = integrations.find((i: any) => i.provider === "google");
  const microsoft = integrations.find((i: any) => i.provider === "microsoft");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get("calendar_connected");
    const error = params.get("calendar_error");
    if (connected) {
      toast({ title: `${connected === "google" ? "Google Calendar" : "Microsoft 365"} connected successfully` });
      window.history.replaceState({}, "", "/settings");
      refetch();
    }
    if (error) {
      toast({ title: `Failed to connect ${error === "google" ? "Google Calendar" : "Microsoft 365"}`, variant: "destructive" });
      window.history.replaceState({}, "", "/settings");
    }
  }, []);

  const handleDisconnect = (provider: "google" | "microsoft") => {
    disconnect.mutate({ provider }, {
      onSuccess: () => {
        toast({ title: `${provider === "google" ? "Google Calendar" : "Microsoft 365"} disconnected` });
        refetch();
      },
      onError: () => toast({ title: "Failed to disconnect", variant: "destructive" }),
    });
  };

  const PROVIDERS = [
    {
      key: "google" as const,
      label: "Google Calendar",
      icon: "🗓️",
      connectUrl: "/api/auth/google/connect",
      data: google,
      configured: setupInfo?.googleConfigured ?? false,
      redirectUri: setupInfo?.googleRedirectUri ?? "",
    },
    {
      key: "microsoft" as const,
      label: "Microsoft 365",
      icon: "📅",
      connectUrl: "/api/auth/microsoft/connect",
      data: microsoft,
      configured: setupInfo?.microsoftConfigured ?? false,
      redirectUri: setupInfo?.microsoftRedirectUri ?? "",
    },
  ];

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calendar className="w-4 h-4 text-primary" /> Calendar Integrations
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          Connect your calendar to automatically sync confirmed meetings. Events are created, updated, and deleted in real time.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {PROVIDERS.map(({ key, label, icon, connectUrl, data, configured, redirectUri }) => (
          <div key={key} className="rounded-lg border border-border bg-card/50 overflow-hidden">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <span className="text-xl">{icon}</span>
                <div>
                  <p className="font-medium text-sm">{label}</p>
                  {data?.connected && data.email ? (
                    <p className="text-xs text-muted-foreground">{data.email}</p>
                  ) : configured ? (
                    <p className="text-xs text-muted-foreground">Ready to connect</p>
                  ) : (
                    <p className="text-xs text-amber-400/80 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Credentials not configured
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {data?.connected ? (
                  <>
                    <Badge variant="outline" className="text-emerald-400 border-emerald-400/30 bg-emerald-400/10 flex items-center gap-1 text-[10px]">
                      <CheckCircle2 className="w-3 h-3" /> Connected
                    </Badge>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDisconnect(key)}
                      disabled={disconnect.isPending}
                      className="h-7 text-xs"
                    >
                      {disconnect.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <XCircle className="w-3 h-3 mr-1" />}
                      Disconnect
                    </Button>
                  </>
                ) : configured ? (
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                    className="h-7 text-xs"
                  >
                    <a href={connectUrl}>
                      <ExternalLink className="w-3 h-3 mr-1" /> Connect
                    </a>
                  </Button>
                ) : (
                  <Badge variant="outline" className="text-amber-400 border-amber-400/30 bg-amber-400/10 flex items-center gap-1 text-[10px]">
                    Setup required
                  </Badge>
                )}
              </div>
            </div>
            {!configured && redirectUri && (
              <div className="px-4 pb-4 border-t border-border/40 pt-3">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-[11px] text-muted-foreground font-medium">Your redirect URI (needed for app registration):</p>
                </div>
                <div className="flex items-center bg-muted/50 border border-border rounded px-2.5 py-1.5 mb-2">
                  <code className="text-[11px] text-cyan-400 font-mono break-all flex-1">{redirectUri}</code>
                  <CopyButton value={redirectUri} />
                </div>
                <SetupGuide provider={key} redirectUri={redirectUri} />
              </div>
            )}
          </div>
        ))}
        <p className="text-[11px] text-muted-foreground">
          When a meeting is confirmed, it will be automatically created in your connected calendar.
          Meeting cancellations will also remove the calendar event.
        </p>
      </CardContent>
    </Card>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      await customFetch("/api/users/me/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      toast({ title: "Password changed successfully" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      toast({
        title: "Failed to change password",
        description: err?.data?.error || "Please check your current password.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and preferences</p>
      </div>

      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="w-4 h-4 text-primary" /> Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <Label className="text-muted-foreground text-xs uppercase tracking-wide">Name</Label>
              <p className="font-medium mt-1">{user?.name}</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs uppercase tracking-wide">Email</Label>
              <p className="font-medium mt-1">{user?.email}</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs uppercase tracking-wide">Role</Label>
              <p className="font-medium mt-1 capitalize">{user?.role}</p>
            </div>
            <div>
              <Label className="text-muted-foreground text-xs uppercase tracking-wide">Member Since</Label>
              <p className="font-medium mt-1">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString("en-SA", { day: "numeric", month: "long", year: "numeric" }) : "—"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <CalendarIntegrations />

      <Card className="border-border">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="w-4 h-4 text-primary" /> Change Password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-2">
              <Label>Current Password</Label>
              <div className="relative">
                <Input
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>New Password</Label>
              <div className="relative">
                <Input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Confirm New Password</Label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
              {confirmPassword && newPassword !== confirmPassword && (
                <p className="text-xs text-destructive">Passwords don't match</p>
              )}
            </div>
            <Button
              type="submit"
              disabled={loading || !currentPassword || !newPassword || newPassword !== confirmPassword}
              className="w-full"
            >
              {loading ? "Changing…" : "Change Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
