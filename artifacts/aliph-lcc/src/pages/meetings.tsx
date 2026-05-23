import { useState } from "react";
import { useLocation } from "wouter";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import {
  Calendar, Clock, Video, MapPin, CheckCircle2, XCircle,
  AlertCircle, RefreshCw, ChevronRight, CalendarDays,
} from "lucide-react";

type MeetingWithLead = {
  id: number;
  leadId: number;
  leadName: string;
  leadOrganization: string;
  ownerName: string;
  meetingDate: string;
  scheduledAt: string | null;
  duration: number | null;
  meetingType: string;
  status: "scheduled" | "confirmed" | "cancelled" | "completed";
  calendarSyncStatus: "none" | "synced" | "failed";
  location: string | null;
  meetingLink: string | null;
  outcome: string | null;
  nextStep: string | null;
  createdByName: string;
  createdAt: string;
};

const STATUS_COLORS: Record<string, string> = {
  scheduled: "text-amber-400 border-amber-400/30 bg-amber-400/10",
  confirmed: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
  cancelled: "text-red-400 border-red-400/30 bg-red-400/10",
  completed: "text-blue-400 border-blue-400/30 bg-blue-400/10",
};

const STATUS_ICONS: Record<string, typeof Calendar> = {
  scheduled: Calendar,
  confirmed: CheckCircle2,
  cancelled: XCircle,
  completed: CheckCircle2,
};

const SYNC_BADGES: Record<string, { label: string; class: string }> = {
  synced: { label: "Synced", class: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10" },
  failed: { label: "Sync failed", class: "text-red-400 border-red-400/30 bg-red-400/10" },
  none: { label: "Not synced", class: "text-muted-foreground border-border" },
};

function formatDateTime(scheduledAt: string | null, meetingDate: string): string {
  if (scheduledAt) {
    return new Date(scheduledAt).toLocaleString("en-SA", {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  }
  return new Date(meetingDate).toLocaleDateString("en-SA", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function isUpcoming(m: MeetingWithLead): boolean {
  const dateStr = m.scheduledAt ?? m.meetingDate;
  return new Date(dateStr) >= new Date();
}

export default function Meetings() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [, setLocation] = useLocation();

  const { data: meetings = [], isLoading, refetch } = useQuery<MeetingWithLead[]>({
    queryKey: ["meetings", statusFilter, timeFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      const today = new Date().toISOString().split("T")[0];
      if (timeFilter === "upcoming") params.set("from", today);
      if (timeFilter === "past") params.set("to", today);
      return customFetch(`/api/meetings${params.size ? `?${params}` : ""}`);
    },
  });

  const filtered = meetings.filter((m) => {
    if (timeFilter === "upcoming") return isUpcoming(m);
    if (timeFilter === "past") return !isUpcoming(m);
    return true;
  });

  const upcoming = meetings.filter(isUpcoming).length;
  const confirmed = meetings.filter((m) => m.status === "confirmed").length;
  const synced = meetings.filter((m) => m.calendarSyncStatus === "synced").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Meetings</h1>
        <p className="text-muted-foreground mt-1">All scheduled and past meetings across leads</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Upcoming", value: upcoming, icon: CalendarDays, color: "text-amber-400" },
          { label: "Confirmed", value: confirmed, icon: CheckCircle2, color: "text-emerald-400" },
          { label: "Synced to Calendar", value: synced, icon: RefreshCw, color: "text-primary" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border-border bg-card/50">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg bg-background ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Select value={timeFilter} onValueChange={setTimeFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Time</SelectItem>
            <SelectItem value="upcoming">Upcoming</SelectItem>
            <SelectItem value="past">Past</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon" onClick={() => refetch()} title="Refresh">
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-lg bg-card animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <CalendarDays className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No meetings found</p>
          <p className="text-sm mt-1">Schedule meetings from individual lead pages</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => {
            const StatusIcon = STATUS_ICONS[m.status] ?? Calendar;
            const sync = SYNC_BADGES[m.calendarSyncStatus] ?? SYNC_BADGES.none;
            return (
              <Card
                key={m.id}
                className="border-border bg-card/50 hover:bg-card cursor-pointer transition-colors"
                onClick={() => setLocation(`/leads/${m.leadId}`)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className={`p-2 rounded-lg bg-background shrink-0 ${STATUS_COLORS[m.status]?.split(" ")[0] ?? "text-muted-foreground"}`}>
                        <StatusIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <span className="font-semibold text-sm">{m.leadName}</span>
                          <span className="text-muted-foreground text-xs">@</span>
                          <span className="text-primary text-sm font-medium">{m.leadOrganization}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDateTime(m.scheduledAt, m.meetingDate)}
                          </span>
                          {m.duration && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {m.duration} min
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Video className="w-3 h-3" />
                            {m.meetingType}
                          </span>
                          {m.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {m.location}
                            </span>
                          )}
                        </div>
                        {m.outcome && (
                          <p className="text-xs text-muted-foreground mt-1 truncate">Outcome: {m.outcome}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className={`text-[10px] uppercase ${STATUS_COLORS[m.status]}`}>
                        {m.status}
                      </Badge>
                      <Badge variant="outline" className={`text-[10px] hidden md:flex items-center gap-1 ${sync.class}`}>
                        {m.calendarSyncStatus === "synced" ? <CheckCircle2 className="w-2.5 h-2.5" /> : m.calendarSyncStatus === "failed" ? <AlertCircle className="w-2.5 h-2.5" /> : null}
                        {sync.label}
                      </Badge>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
