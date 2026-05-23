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
} from "@workspace/api-client-react";
import { Eye, EyeOff, KeyRound, User, Calendar, CheckCircle2, XCircle, ExternalLink, Loader2 } from "lucide-react";

function CalendarIntegrations() {
  const { toast } = useToast();
  const { data: integrations = [], refetch } = useGetCalendarStatus();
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
    },
    {
      key: "microsoft" as const,
      label: "Microsoft 365",
      icon: "📅",
      connectUrl: "/api/auth/microsoft/connect",
      data: microsoft,
    },
  ];

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Calendar className="w-4 h-4 text-primary" /> Calendar Integrations
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          Connect your calendar to automatically sync confirmed meetings. Requires OAuth app credentials
          (GOOGLE_CLIENT_ID / MICROSOFT_CLIENT_ID) to be configured on the server.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {PROVIDERS.map(({ key, label, icon, connectUrl, data }) => (
          <div key={key} className="flex items-center justify-between p-4 rounded-lg border border-border bg-card/50">
            <div className="flex items-center gap-3">
              <span className="text-xl">{icon}</span>
              <div>
                <p className="font-medium text-sm">{label}</p>
                {data?.connected && data.email ? (
                  <p className="text-xs text-muted-foreground">{data.email}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">Not connected</p>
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
              ) : (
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
              )}
            </div>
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
