import { useListLeads, useApplyQuickOutcome, getListLeadsQueryKey, QuickOutcomeInputOutcome } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useSearch } from "wouter";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Zap, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from "xlsx";

const QUICK_OUTCOMES: { value: QuickOutcomeInputOutcome; label: string }[] = [
  { value: "interested", label: "Interested → Qualify" },
  { value: "need_proposal", label: "Needs Proposal" },
  { value: "need_demo", label: "Needs Demo" },
  { value: "asked_to_follow_up_later", label: "Follow Up Later" },
  { value: "need_internal_discussion", label: "Needs Internal Discussion" },
  { value: "introduced_another_person", label: "Introduced Another Contact" },
  { value: "converted", label: "Converted ✓" },
  { value: "not_relevant", label: "Not Relevant / Close" },
];

const STAGES = [
  "New Contact", "First Conversation Done", "Qualified",
  "Need Discovery Meeting", "Solution Fit Identified", "Meeting Confirmed",
  "Proposal / Demo Needed", "Proposal Sent", "Follow-up Required",
  "Negotiation / Decision", "Converted", "Long-Term Nurture", "Not Relevant / Closed",
];

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 30) return `${Math.floor(days / 30)}mo ago`;
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (mins > 0) return `${mins}m ago`;
  return "just now";
}

function staleness(dateStr: string): "fresh" | "warn" | "cold" {
  const days = (Date.now() - new Date(dateStr).getTime()) / 86400000;
  if (days < 3) return "fresh";
  if (days < 7) return "warn";
  return "cold";
}

const stalenessStyle = {
  fresh: "text-emerald-400",
  warn: "text-amber-400",
  cold: "text-red-400",
};

export default function Leads() {
  const urlSearch = useSearch();
  const urlParams = new URLSearchParams(urlSearch);

  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState(urlParams.get("priority") ?? "all");
  const [stageFilter, setStageFilter] = useState(
    urlParams.get("stage") ? decodeURIComponent(urlParams.get("stage")!) : "all"
  );

  const { data: leads, isLoading } = useListLeads({ search });
  const applyOutcome = useApplyQuickOutcome();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = useMemo(() => {
    if (!leads) return [];
    return leads.filter((l) => {
      if (priorityFilter !== "all" && l.priority !== priorityFilter) return false;
      if (stageFilter !== "all" && l.stage !== stageFilter) return false;
      return true;
    });
  }, [leads, priorityFilter, stageFilter]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "hot": return "bg-red-500/20 text-red-500 hover:bg-red-500/30";
      case "warm": return "bg-amber-500/20 text-amber-500 hover:bg-amber-500/30";
      case "normal": return "bg-blue-500/20 text-blue-500 hover:bg-blue-500/30";
      case "low": return "bg-gray-500/20 text-gray-500 hover:bg-gray-500/30";
      default: return "";
    }
  };

  const handleOutcome = (leadId: number, outcome: QuickOutcomeInputOutcome) => {
    applyOutcome.mutate(
      { id: leadId, data: { outcome } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
          toast({ title: "Outcome logged" });
        },
      }
    );
  };

  const handleExport = () => {
    if (!filtered || filtered.length === 0) {
      toast({ title: "Nothing to export", description: "No leads match the current filters.", variant: "destructive" });
      return;
    }
    const rows = filtered.map((l) => ({
      "Name": l.fullName,
      "Organization": l.organization,
      "Role": l.role,
      "Stage": l.stage,
      "Priority": l.priority,
      "Temperature": l.temperature,
      "Owner": (l as any).ownerName ?? "",
      "Phone": (l as any).phone ?? "",
      "Email": (l as any).email ?? "",
      "City": (l as any).city ?? "",
      "Next Action": (l as any).nextAction ?? "",
      "Follow-up Date": (l as any).nextFollowupDate ?? "",
      "Est. Value (SAR)": (l as any).estimatedValue ?? "",
      "Lead Type": (l as any).leadType ?? "",
      "Source": (l as any).source ?? "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Leads");
    XLSX.writeFile(wb, `aliph-leads-${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
          <p className="text-muted-foreground mt-1">
            {filtered.length !== (leads?.length ?? 0)
              ? `${filtered.length} of ${leads?.length ?? 0} leads`
              : `${leads?.length ?? 0} active opportunities`}
          </p>
        </div>
        <div className="flex gap-2 w-full md:w-auto flex-wrap">
          <Input
            placeholder="Search leads..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full md:w-48"
          />
          <Button variant="outline" size="icon" onClick={handleExport} title="Export to Excel" className="shrink-0">
            <Download className="w-4 h-4" />
          </Button>
          <Button asChild className="shrink-0">
            <Link href="/leads/new">+ New Lead</Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "hot", "warm", "normal", "low"].map((p) => (
          <button
            key={p}
            onClick={() => setPriorityFilter(p)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
              priorityFilter === p
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border text-muted-foreground hover:border-primary/50"
            }`}
          >
            {p === "all" ? "All priorities" : p === "hot" ? "🔴 Hot" : p === "warm" ? "🟡 Warm" : p === "normal" ? "🔵 Normal" : "⚪ Low"}
          </button>
        ))}
        <Select value={stageFilter} onValueChange={setStageFilter}>
          <SelectTrigger className="h-7 text-xs w-auto min-w-[160px] border-border">
            <SelectValue placeholder="All stages" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        {(priorityFilter !== "all" || stageFilter !== "all") && (
          <button
            onClick={() => { setPriorityFilter("all"); setStageFilter("all"); }}
            className="px-3 py-1 rounded-full text-xs text-muted-foreground border border-border hover:border-destructive/50 hover:text-destructive transition-all"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="grid gap-3">
        {isLoading ? (
          [1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)
        ) : filtered.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">No leads match the current filters.</div>
        ) : (
          filtered.map(lead => {
            const age = (lead as any).updatedAt as string;
            const stale = staleness(age);
            return (
              <Link key={lead.id} href={`/leads/${lead.id}`}>
                <Card className="hover:bg-secondary/50 transition-colors cursor-pointer border-border group">
                  <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-base leading-tight">{lead.fullName}</span>
                          <span className="text-muted-foreground text-sm">@ {lead.organization}</span>
                          {lead.hasWarnings && <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                          <span>{lead.role}</span>
                          <span className="hidden md:inline text-border">·</span>
                          <span className="hidden md:inline">{lead.stage}</span>
                          {age && (
                            <>
                              <span className="text-border">·</span>
                              <span className={stalenessStyle[stale]} title={`Last updated ${new Date(age).toLocaleString()}`}>
                                {timeAgo(age)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap md:flex-nowrap shrink-0">
                        <div className="flex gap-1">
                          {Array.from({ length: lead.temperature }).map((_, i) => (
                            <div key={i} className="w-2 h-2 rounded-full bg-primary" />
                          ))}
                          {Array.from({ length: 5 - lead.temperature }).map((_, i) => (
                            <div key={i} className="w-2 h-2 rounded-full bg-primary/20" />
                          ))}
                        </div>
                        <Badge variant="secondary" className={`text-xs ${getPriorityColor(lead.priority)}`}>
                          {lead.priority}
                        </Badge>

                        <div
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                        >
                          <Select
                            value=""
                            onValueChange={(outcome) => handleOutcome(lead.id, outcome as QuickOutcomeInputOutcome)}
                          >
                            <SelectTrigger className="h-7 text-xs w-36 border-primary/30 text-primary bg-primary/5 hover:bg-primary/10">
                              <Zap className="w-3 h-3 mr-1 shrink-0" />
                              <SelectValue placeholder="Log outcome" />
                            </SelectTrigger>
                            <SelectContent>
                              {QUICK_OUTCOMES.map(o => (
                                <SelectItem key={o.value} value={o.value} className="text-xs">
                                  {o.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
