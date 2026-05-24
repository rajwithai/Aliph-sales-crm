import { useState } from "react";
import { useParams, useLocation } from "wouter";
import {
  useGetLead,
  useUpdateLead,
  useUpdateLeadStage,
  useApplyQuickOutcome,
  useCreateMeetingNote,
  useUpdateMeetingNote,
  useDeleteMeetingNote,
  useConfirmMeeting,
  useSyncMeeting,
  useCreateComment,
  useCreateCommitment,
  useUpdateCommitment,
  useDeleteLead,
  useListUsers,
  getGetLeadQueryKey,
  getListLeadsQueryKey,
  QuickOutcomeInputOutcome,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth-provider";
import {
  AlertCircle, Phone, Mail, Linkedin, MapPin, Calendar,
  CheckCircle2, Circle, Clock, Plus, ChevronRight, Trash2, Bell,
  FileText, MessageSquare, Target, Activity, Edit2, Link2,
  RefreshCw, XCircle,
} from "lucide-react";
import { DatePicker } from "@/components/date-picker";

const STAGES = [
  "New Contact",
  "First Conversation Done",
  "Qualified",
  "Need Discovery Meeting",
  "Solution Fit Identified",
  "Meeting Confirmed",
  "Proposal / Demo Needed",
  "Proposal Sent",
  "Follow-up Required",
  "Negotiation / Decision",
  "Converted",
  "Long-Term Nurture",
  "Not Relevant / Closed",
];

const QUICK_OUTCOMES = [
  { value: "interested", label: "Interested → Qualify" },
  { value: "need_proposal", label: "Needs Proposal" },
  { value: "need_demo", label: "Needs Demo" },
  { value: "need_internal_discussion", label: "Needs Internal Discussion" },
  { value: "asked_to_follow_up_later", label: "Follow Up Later" },
  { value: "introduced_another_person", label: "Introduced Another Contact" },
  { value: "converted", label: "Converted ✓" },
  { value: "not_relevant", label: "Not Relevant / Close" },
];

const MEETING_STATUS_STYLES: Record<string, string> = {
  scheduled: "text-amber-400 border-amber-400/30 bg-amber-400/10",
  confirmed: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
  cancelled: "text-red-400 border-red-400/30 bg-red-400/10",
  completed: "text-blue-400 border-blue-400/30 bg-blue-400/10",
};

const editSchema = z.object({
  fullName: z.string().min(1),
  organization: z.string().min(1),
  role: z.string().min(1),
  priority: z.enum(["hot", "warm", "normal", "low"]),
  temperature: z.coerce.number().min(1).max(5),
  leadType: z.string().min(1),
  relationshipValue: z.string().min(1),
  ownerId: z.coerce.number().min(1),
  source: z.string().optional(),
  nextAction: z.string().optional(),
  nextFollowupDate: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  linkedinUrl: z.string().optional(),
  city: z.string().optional(),
  notes: z.string().optional(),
  estimatedValue: z.coerce.number().optional(),
  opportunityType: z.string().optional(),
  decisionRole: z.string().optional(),
  influenceLevel: z.string().optional(),
});

const meetingNoteSchema = z.object({
  meetingDate: z.string().min(1, "Date required"),
  scheduledAt: z.string().optional(),
  duration: z.coerce.number().optional(),
  location: z.string().optional(),
  meetingLink: z.string().optional(),
  status: z.enum(["scheduled", "confirmed", "cancelled", "completed"]).optional(),
  meetingType: z.string().min(1, "Type required"),
  participants: z.string().optional(),
  agendaDiscussed: z.string().optional(),
  painPointsIdentified: z.string().optional(),
  aliphServicesDiscussed: z.string().optional(),
  opportunityType: z.string().optional(),
  outcome: z.string().optional(),
  nextStep: z.string().optional(),
});

const reminderSchema = z.object({
  reminderType: z.string().min(1, "Reminder type required"),
  dueAt: z.string().optional(),
});

const MEETING_TYPES = ["In-person meeting", "Zoom / Google Meet", "Phone call", "WhatsApp call", "Teams", "Other"];
const DURATIONS = [30, 45, 60, 90, 120];

function MeetingForm({
  form,
  onSubmit,
  isPending,
  submitLabel,
}: {
  form: ReturnType<typeof useForm<z.infer<typeof meetingNoteSchema>>>;
  onSubmit: (data: z.infer<typeof meetingNoteSchema>) => void;
  isPending: boolean;
  submitLabel: string;
}) {
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="meetingDate" render={({ field }) => (
            <FormItem>
              <FormLabel>Date *</FormLabel>
              <FormControl>
                <DatePicker value={field.value} onChange={field.onChange} placeholder="Select date" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="scheduledAt" render={({ field }) => (
            <FormItem><FormLabel>Time (optional)</FormLabel><FormControl><Input type="datetime-local" {...field} /></FormControl></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="meetingType" render={({ field }) => (
            <FormItem>
              <FormLabel>Type *</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  {MEETING_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="duration" render={({ field }) => (
            <FormItem>
              <FormLabel>Duration</FormLabel>
              <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? String(field.value) : "60"}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  {DURATIONS.map(d => <SelectItem key={d} value={String(d)}>{d} min</SelectItem>)}
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="confirmed">Confirmed ✓</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="location" render={({ field }) => (
            <FormItem><FormLabel>Location</FormLabel><FormControl><Input placeholder="e.g. Riyadh office" {...field} /></FormControl></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="meetingLink" render={({ field }) => (
          <FormItem><FormLabel>Meeting Link</FormLabel><FormControl><Input placeholder="https://meet.google.com/…" {...field} /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="participants" render={({ field }) => (
          <FormItem><FormLabel>Participants</FormLabel><FormControl><Input placeholder="Names present" {...field} /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="agendaDiscussed" render={({ field }) => (
          <FormItem><FormLabel>Agenda / What was discussed</FormLabel><FormControl><Textarea className="min-h-[80px]" {...field} /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="painPointsIdentified" render={({ field }) => (
          <FormItem><FormLabel>Pain Points / Needs</FormLabel><FormControl><Textarea className="min-h-[60px]" {...field} /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="outcome" render={({ field }) => (
          <FormItem><FormLabel>Outcome</FormLabel><FormControl><Input placeholder="e.g. Interested, wants proposal" {...field} /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="nextStep" render={({ field }) => (
          <FormItem><FormLabel>Next Step</FormLabel><FormControl><Input placeholder="e.g. Send proposal by Thursday" {...field} /></FormControl></FormItem>
        )} />
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Saving…" : submitLabel}
        </Button>
      </form>
    </Form>
  );
}

export default function LeadDetail() {
  const { id } = useParams<{ id: string }>();
  const leadId = parseInt(id || "0");
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [editingMeetingId, setEditingMeetingId] = useState<number | null>(null);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [newCommitment, setNewCommitment] = useState("");
  const [newCommitmentDue, setNewCommitmentDue] = useState("");
  const [retryingSyncIds, setRetryingSyncIds] = useState<Set<number>>(new Set());

  const { data: lead, isLoading } = useGetLead(leadId, {
    query: { enabled: !!leadId, queryKey: getGetLeadQueryKey(leadId) },
  });

  const refetch = () => queryClient.refetchQueries({ queryKey: getGetLeadQueryKey(leadId) });

  const updateStage = useUpdateLeadStage();
  const applyOutcome = useApplyQuickOutcome();
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();
  const createMeeting = useCreateMeetingNote();
  const updateMeeting = useUpdateMeetingNote();
  const deleteMeeting = useDeleteMeetingNote();
  const confirmMeeting = useConfirmMeeting();
  const syncMeeting = useSyncMeeting();
  const createComment = useCreateComment();
  const createCommitment = useCreateCommitment();
  const updateCommitment = useUpdateCommitment();
  const { data: users } = useListUsers();

  const editLeadForm = useForm<z.infer<typeof editSchema>>({ resolver: zodResolver(editSchema) });
  const createMeetingForm = useForm<z.infer<typeof meetingNoteSchema>>({
    resolver: zodResolver(meetingNoteSchema),
    defaultValues: { meetingDate: new Date().toISOString().split("T")[0], meetingType: "Zoom / Google Meet", status: "scheduled", duration: 60 },
  });
  const editMeetingForm = useForm<z.infer<typeof meetingNoteSchema>>({ resolver: zodResolver(meetingNoteSchema) });
  const reminderForm = useForm<z.infer<typeof reminderSchema>>({
    resolver: zodResolver(reminderSchema),
    defaultValues: { reminderType: "Follow-up call" },
  });

  if (isLoading || !lead) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-96" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const openLeadEdit = () => {
    editLeadForm.reset({
      fullName: lead.fullName, organization: lead.organization, role: lead.role,
      priority: lead.priority as any, temperature: lead.temperature,
      leadType: lead.leadType, relationshipValue: lead.relationshipValue,
      ownerId: lead.ownerId, source: (lead as any).source ?? "",
      nextAction: lead.nextAction ?? "",
      nextFollowupDate: lead.nextFollowupDate ?? "", phone: lead.phone ?? "",
      email: lead.email ?? "", linkedinUrl: lead.linkedinUrl ?? "",
      city: lead.city ?? "", notes: lead.notes ?? "",
      estimatedValue: lead.estimatedValue ?? undefined,
      opportunityType: lead.opportunityType ?? "",
      decisionRole: lead.decisionRole ?? "", influenceLevel: lead.influenceLevel ?? "",
    });
    setEditOpen(true);
  };

  const openMeetingEdit = (m: any) => {
    editMeetingForm.reset({
      meetingDate: m.meetingDate ?? "",
      scheduledAt: m.scheduledAt ?? "",
      duration: m.duration ?? 60,
      location: m.location ?? "",
      meetingLink: m.meetingLink ?? "",
      status: m.status ?? "scheduled",
      meetingType: m.meetingType ?? "Zoom / Google Meet",
      participants: m.participants ?? "",
      agendaDiscussed: m.agendaDiscussed ?? "",
      painPointsIdentified: m.painPointsIdentified ?? "",
      aliphServicesDiscussed: m.aliphServicesDiscussed ?? "",
      opportunityType: m.opportunityType ?? "",
      outcome: m.outcome ?? "",
      nextStep: m.nextStep ?? "",
    });
    setEditingMeetingId(m.id);
  };

  const onEditLeadSubmit = (data: z.infer<typeof editSchema>) => {
    const payload: Record<string, unknown> = { ...data };
    if (!payload.email) delete payload.email;
    if (!payload.linkedinUrl) delete payload.linkedinUrl;
    if (!payload.nextFollowupDate) delete payload.nextFollowupDate;
    updateLead.mutate({ id: leadId, data: payload as any }, {
      onSuccess: () => { refetch(); setEditOpen(false); },
    });
  };

  const onCreateMeeting = (data: z.infer<typeof meetingNoteSchema>) => {
    createMeeting.mutate({ leadId, data: data as any }, {
      onSuccess: (result) => {
        refetch();
        setMeetingOpen(false);
        createMeetingForm.reset({ meetingDate: new Date().toISOString().split("T")[0], meetingType: "Zoom / Google Meet", status: "scheduled", duration: 60 });
        if ((result as any)?.status === "confirmed") {
          toast({ title: "Meeting scheduled and confirmed — syncing to calendar" });
        } else {
          toast({ title: "Meeting scheduled" });
        }
      },
    });
  };

  const onEditMeeting = (data: z.infer<typeof meetingNoteSchema>) => {
    if (!editingMeetingId) return;
    updateMeeting.mutate({ leadId, id: editingMeetingId, data: data as any }, {
      onSuccess: () => { refetch(); setEditingMeetingId(null); toast({ title: "Meeting updated" }); },
      onError: () => toast({ title: "Failed to update meeting", variant: "destructive" }),
    });
  };

  const handleConfirmMeeting = (meetingId: number) => {
    confirmMeeting.mutate({ leadId, id: meetingId }, {
      onSuccess: () => { refetch(); toast({ title: "Meeting confirmed — syncing to calendar" }); },
      onError: () => toast({ title: "Failed to confirm meeting", variant: "destructive" }),
    });
  };

  const handleRetrySync = (meetingId: number) => {
    setRetryingSyncIds(prev => new Set([...prev, meetingId]));
    syncMeeting.mutate({ leadId, id: meetingId }, {
      onSuccess: () => {
        setRetryingSyncIds(prev => { const next = new Set(prev); next.delete(meetingId); return next; });
        refetch();
        toast({ title: "Calendar sync re-triggered" });
      },
      onError: () => {
        setRetryingSyncIds(prev => { const next = new Set(prev); next.delete(meetingId); return next; });
        toast({ title: "Sync failed — check calendar credentials in Settings", variant: "destructive" });
      },
    });
  };

  const handleDeleteMeeting = (meetingId: number) => {
    if (!confirm("Delete this meeting? This cannot be undone.")) return;
    deleteMeeting.mutate({ leadId, id: meetingId }, {
      onSuccess: () => { refetch(); toast({ title: "Meeting deleted" }); },
      onError: () => toast({ title: "Failed to delete meeting", variant: "destructive" }),
    });
  };

  const onAddComment = () => {
    if (!newComment.trim()) return;
    createComment.mutate({ leadId, data: { text: newComment } }, {
      onSuccess: () => { refetch(); setNewComment(""); },
      onError: () => toast({ title: "Failed to add comment", variant: "destructive" }),
    });
  };

  const onAddCommitment = () => {
    if (!newCommitment.trim()) return;
    createCommitment.mutate(
      { leadId, data: { description: newCommitment, dueDate: newCommitmentDue || undefined } as any },
      { onSuccess: () => { refetch(); setNewCommitment(""); setNewCommitmentDue(""); } },
    );
  };

  const onAddReminder = async (data: z.infer<typeof reminderSchema>) => {
    try {
      await customFetch(`/api/leads/${leadId}/reminders`, { method: "POST", body: JSON.stringify(data) });
      toast({ title: "Reminder set" });
      setReminderOpen(false);
      reminderForm.reset();
    } catch {
      toast({ title: "Failed to set reminder", variant: "destructive" });
    }
  };

  const handleDelete = () => {
    if (confirm(`Delete ${lead.fullName}? This cannot be undone.`)) {
      deleteLead.mutate({ id: leadId }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
          setLocation("/leads");
        },
      });
    }
  };

  const priorityColors: Record<string, string> = {
    hot: "text-red-500 border-red-500/40 bg-red-500/10",
    warm: "text-amber-500 border-amber-500/40 bg-amber-500/10",
    normal: "text-blue-400 border-blue-400/40 bg-blue-400/10",
    low: "text-gray-400 border-gray-400/40 bg-gray-400/10",
  };

  const meetings = (lead as any).meetings ?? [];
  const activities = (lead as any).activities ?? [];
  const comments = (lead as any).comments ?? [];
  const commitments = (lead as any).commitments ?? [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {lead.hasWarnings && (lead.warningMessages?.length ?? 0) > 0 && (
        <Alert className="bg-amber-500/10 border-amber-500/30 text-amber-400">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Action Required</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4 mt-1 space-y-1">
              {lead.warningMessages!.map((msg, i) => <li key={i}>{msg}</li>)}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{lead.fullName}</h1>
            <Badge variant="outline" className={`uppercase text-xs ${priorityColors[lead.priority]}`}>{lead.priority}</Badge>
            <Badge variant="outline" className="text-primary border-primary/40 bg-primary/10">{lead.temperature}/5 🔥</Badge>
          </div>
          <p className="text-lg text-muted-foreground">{lead.role} <span className="text-primary font-medium">@ {lead.organization}</span></p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={openLeadEdit}><Edit2 className="w-3 h-3 mr-1" /> Edit</Button>
          <Dialog open={reminderOpen} onOpenChange={setReminderOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline"><Bell className="w-3 h-3 mr-1" /> Remind</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Set Reminder</DialogTitle></DialogHeader>
              <Form {...reminderForm}>
                <form onSubmit={reminderForm.handleSubmit(onAddReminder)} className="space-y-4">
                  <FormField control={reminderForm.control} name="reminderType" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reminder Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          {["Follow-up call", "Send email", "WhatsApp message", "Schedule meeting", "Send proposal", "Check decision"].map(t => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <FormField control={reminderForm.control} name="dueAt" render={({ field }) => (
                    <FormItem><FormLabel>Due Date & Time (optional)</FormLabel><FormControl><Input type="datetime-local" {...field} /></FormControl></FormItem>
                  )} />
                  <Button type="submit" className="w-full">Set Reminder</Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          {user?.role === "admin" && (
            <Button size="sm" variant="destructive" onClick={handleDelete}><Trash2 className="w-3 h-3 mr-1" /> Delete</Button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center p-4 bg-card border border-border rounded-lg">
        <div className="flex-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Current Stage</p>
          <Select value={lead.stage} onValueChange={(stage) => updateStage.mutate({ id: leadId, data: { stage } }, { onSuccess: refetch })}>
            <SelectTrigger className="w-full md:w-72 border-primary/40 text-primary font-medium"><SelectValue /></SelectTrigger>
            <SelectContent>{STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="flex-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Quick Outcome</p>
          <Select value="" onValueChange={(outcome) => {
            applyOutcome.mutate({ id: leadId, data: { outcome: outcome as QuickOutcomeInputOutcome } }, {
              onSuccess: () => { refetch(); toast({ title: "Outcome applied — stage updated" }); },
            });
          }}>
            <SelectTrigger className="w-full md:w-64"><SelectValue placeholder="Apply outcome…" /></SelectTrigger>
            <SelectContent>{QUICK_OUTCOMES.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="w-full flex flex-wrap h-auto bg-card border border-border">
          <TabsTrigger value="overview" className="flex items-center gap-1"><Target className="w-3 h-3" /> Overview</TabsTrigger>
          <TabsTrigger value="meetings" className="flex items-center gap-1">
            <FileText className="w-3 h-3" /> Meetings {meetings.length > 0 && <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">{meetings.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex items-center gap-1">
            <Activity className="w-3 h-3" /> Activity {activities.length > 0 && <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">{activities.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="comments" className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> Comments {comments.length > 0 && <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">{comments.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="commitments" className="flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Commitments {commitments.length > 0 && <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">{commitments.length}</Badge>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="md:col-span-2 border-border bg-card/50">
              <CardHeader><CardTitle className="text-base">Pipeline Info</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 text-sm">
                {[
                  ["Lead Type", lead.leadType], ["Relationship Value", lead.relationshipValue],
                  ["Owner", lead.ownerName], ["Source", lead.source],
                  ["Opportunity Type", lead.opportunityType], ["Decision Role", lead.decisionRole],
                  ["Influence Level", lead.influenceLevel],
                  ["Est. Value", lead.estimatedValue ? `SAR ${Number(lead.estimatedValue).toLocaleString()}` : "—"],
                ].map(([label, value]) => (
                  <div key={label}><span className="text-muted-foreground block">{label}</span><span className="font-medium">{value || "—"}</span></div>
                ))}
              </CardContent>
            </Card>
            <div className="space-y-4">
              <Card className="border-border bg-card/50">
                <CardHeader className="pb-2"><CardTitle className="text-base">Next Action</CardTitle></CardHeader>
                <CardContent className="text-sm space-y-2">
                  <div className="font-medium text-primary">{lead.nextAction || "None set"}</div>
                  {lead.nextFollowupDate && (
                    <div className="flex items-center gap-1 text-amber-400">
                      <Calendar className="w-3 h-3" />
                      {new Date(lead.nextFollowupDate).toLocaleDateString("en-SA", { day: "numeric", month: "short", year: "numeric" })}
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card className="border-border bg-card/50">
                <CardHeader className="pb-2"><CardTitle className="text-base">Contact</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-sm">
                  {lead.email && <a href={`mailto:${lead.email}`} className="flex items-center gap-2 hover:text-primary"><Mail className="w-3 h-3 text-muted-foreground" />{lead.email}</a>}
                  {lead.phone && <a href={`tel:${lead.phone}`} className="flex items-center gap-2 hover:text-primary"><Phone className="w-3 h-3 text-muted-foreground" />{lead.phone}</a>}
                  {lead.linkedinUrl && <a href={lead.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-primary"><Linkedin className="w-3 h-3 text-muted-foreground" />LinkedIn</a>}
                  {lead.city && <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-3 h-3" />{lead.city}</div>}
                  {!lead.email && !lead.phone && !lead.linkedinUrl && <span className="text-muted-foreground">No contact info</span>}
                </CardContent>
              </Card>
            </div>
          </div>
          {lead.notes && (
            <Card className="border-border bg-card/50">
              <CardHeader className="pb-2"><CardTitle className="text-base">Notes</CardTitle></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{lead.notes}</p></CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="meetings" className="mt-4 space-y-4">
          <div className="flex justify-end">
            <Dialog open={meetingOpen} onOpenChange={setMeetingOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="w-4 h-4 mr-1" /> Schedule Meeting</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Schedule Meeting</DialogTitle></DialogHeader>
                <MeetingForm form={createMeetingForm} onSubmit={onCreateMeeting} isPending={createMeeting.isPending} submitLabel="Save Meeting" />
              </DialogContent>
            </Dialog>
          </div>

          {meetings.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No meetings scheduled yet.</div>
          ) : (
            <div className="space-y-4">
              {meetings.map((m: any) => (
                <Card key={m.id} className="border-border bg-card/50">
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{m.meetingType}</Badge>
                        <span className="text-sm font-medium text-primary">
                          {m.scheduledAt
                            ? new Date(m.scheduledAt).toLocaleString("en-SA", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
                            : new Date(m.meetingDate).toLocaleDateString("en-SA", { day: "numeric", month: "long", year: "numeric" })}
                        </span>
                        {m.duration && <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" /> {m.duration} min</span>}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="outline" className={`uppercase text-[10px] ${MEETING_STATUS_STYLES[m.status] ?? ""}`}>{m.status}</Badge>

                        {retryingSyncIds.has(m.id) ? (
                          <Badge variant="outline" className="text-[10px] text-blue-400 border-blue-400/30 bg-blue-400/10 flex items-center gap-1">
                            <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Syncing…
                          </Badge>
                        ) : m.calendarSyncStatus === "synced" ? (
                          <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-400/30 bg-emerald-400/10 flex items-center gap-1">
                            <CheckCircle2 className="w-2.5 h-2.5" /> Synced
                          </Badge>
                        ) : m.calendarSyncStatus === "failed" ? (
                          <Badge variant="outline" className="text-[10px] text-red-400 border-red-400/30 bg-red-400/10 flex items-center gap-1">
                            <XCircle className="w-2.5 h-2.5" /> Sync failed
                          </Badge>
                        ) : m.calendarSyncStatus === "none" ? (
                          <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/60 flex items-center gap-1">
                            Not synced
                          </Badge>
                        ) : null}

                        {m.status !== "confirmed" && m.status !== "cancelled" && m.status !== "completed" && (
                          <Button size="sm" variant="outline"
                            className="h-6 text-[10px] text-emerald-400 border-emerald-400/30 hover:bg-emerald-400/10"
                            onClick={() => handleConfirmMeeting(m.id)} disabled={confirmMeeting.isPending}>
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Confirm
                          </Button>
                        )}
                        {m.calendarSyncStatus === "failed" && m.status === "confirmed" && !retryingSyncIds.has(m.id) && (
                          <Button size="sm" variant="outline"
                            className="h-6 text-[10px] text-amber-400 border-amber-400/30 hover:bg-amber-400/10"
                            onClick={() => handleRetrySync(m.id)} disabled={syncMeeting.isPending}>
                            <RefreshCw className="w-3 h-3 mr-1" /> Retry Sync
                          </Button>
                        )}
                        <Button size="sm" variant="ghost"
                          className="h-6 text-[10px] text-muted-foreground hover:text-foreground"
                          onClick={() => openMeetingEdit(m)}>
                          <Edit2 className="w-3 h-3 mr-1" /> Edit
                        </Button>
                        <Button size="sm" variant="ghost"
                          className="h-6 text-[10px] text-red-400 hover:text-red-300 hover:bg-red-400/10"
                          onClick={() => handleDeleteMeeting(m.id)} disabled={deleteMeeting.isPending}>
                          <Trash2 className="w-3 h-3 mr-1" /> Delete
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {m.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {m.location}</span>}
                      {m.meetingLink && (
                        <a href={m.meetingLink} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-primary">
                          <Link2 className="w-3 h-3" /> Join link
                        </a>
                      )}
                      {m.participants && <span>👥 {m.participants}</span>}
                    </div>

                    {m.agendaDiscussed && (
                      <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Discussed</p><p className="text-sm">{m.agendaDiscussed}</p></div>
                    )}
                    {m.painPointsIdentified && (
                      <div><p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Pain Points</p><p className="text-sm">{m.painPointsIdentified}</p></div>
                    )}
                    {m.outcome && (
                      <div className="bg-primary/10 border border-primary/20 rounded p-2">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Outcome</p>
                        <p className="text-sm font-medium">{m.outcome}</p>
                      </div>
                    )}
                    {m.nextStep && (
                      <div className="flex items-center gap-2 text-sm text-amber-400">
                        <ChevronRight className="w-3 h-3" /> {m.nextStep}
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground pt-1 border-t border-border">
                      Logged by {m.createdByName}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Dialog open={editingMeetingId !== null} onOpenChange={(open) => { if (!open) setEditingMeetingId(null); }}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Edit Meeting</DialogTitle></DialogHeader>
              <MeetingForm form={editMeetingForm} onSubmit={onEditMeeting} isPending={updateMeeting.isPending} submitLabel="Save Changes" />
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="activity" className="mt-4">
          {activities.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No activity recorded yet.</div>
          ) : (
            <div className="relative space-y-0">
              {activities.map((a: any, i: number) => (
                <div key={a.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
                    {i < activities.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
                  </div>
                  <div className="pb-4">
                    <p className="text-sm">{a.description}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {a.createdByName} · {new Date(a.createdAt).toLocaleString("en-SA", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="comments" className="mt-4 space-y-4">
          <div className="space-y-3">
            {comments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No comments yet.</div>
            ) : (
              comments.map((c: any) => (
                <div key={c.id} className="flex gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                    {c.authorName?.charAt(0)}
                  </div>
                  <div className="flex-1 bg-card border border-border rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium">{c.authorName}</span>
                      <span className="text-xs text-muted-foreground">{new Date(c.createdAt).toLocaleDateString("en-SA", { day: "numeric", month: "short" })}</span>
                    </div>
                    <p className="text-sm">{c.text}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          <Textarea placeholder="Add a comment…" value={newComment} onChange={(e) => setNewComment(e.target.value)}
            className="min-h-[80px]" onKeyDown={(e) => { if (e.key === "Enter" && e.ctrlKey) onAddComment(); }} />
          <Button onClick={onAddComment} disabled={!newComment.trim() || createComment.isPending} size="sm">
            <Plus className="w-3 h-3 mr-1" /> Add Comment
          </Button>
        </TabsContent>

        <TabsContent value="commitments" className="mt-4 space-y-4">
          {commitments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No commitments tracked yet.</div>
          ) : (
            <div className="space-y-2">
              {commitments.map((c: any) => (
                <div key={c.id} className={`flex items-start gap-3 p-3 rounded-lg border ${c.status === "done" ? "border-primary/20 bg-primary/5 opacity-70" : "border-border bg-card/50"}`}>
                  <button onClick={() => updateCommitment.mutate({ leadId, id: c.id, data: { status: c.status === "done" ? "pending" : "done" } }, { onSuccess: refetch })}
                    className="mt-0.5 shrink-0 text-muted-foreground hover:text-primary">
                    {c.status === "done" ? <CheckCircle2 className="w-4 h-4 text-primary" /> : <Circle className="w-4 h-4" />}
                  </button>
                  <div className="flex-1">
                    <p className={`text-sm ${c.status === "done" ? "line-through text-muted-foreground" : ""}`}>{c.description}</p>
                    {c.dueDate && (
                      <p className="text-xs text-amber-400 flex items-center gap-1 mt-0.5"><Clock className="w-3 h-3" /> Due: {new Date(c.dueDate).toLocaleDateString("en-SA")}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-0.5">by {c.createdByName}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <Input placeholder="New commitment or action item…" value={newCommitment}
              onChange={(e) => setNewCommitment(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") onAddCommitment(); }} className="flex-1" />
            <DatePicker value={newCommitmentDue} onChange={setNewCommitmentDue} placeholder="Due date" className="w-40" />
            <Button onClick={onAddCommitment} disabled={!newCommitment.trim()} size="sm"><Plus className="w-4 h-4" /></Button>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Lead</DialogTitle></DialogHeader>
          <Form {...editLeadForm}>
            <form onSubmit={editLeadForm.handleSubmit(onEditLeadSubmit)} className="space-y-5">

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Contact Info</p>
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={editLeadForm.control} name="fullName" render={({ field }) => (
                    <FormItem><FormLabel>Full Name *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="organization" render={({ field }) => (
                    <FormItem><FormLabel>Organization *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="role" render={({ field }) => (
                    <FormItem><FormLabel>Role / Title *</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="city" render={({ field }) => (
                    <FormItem><FormLabel>City</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl></FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="phone" render={({ field }) => (
                    <FormItem><FormLabel>Phone / WhatsApp</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="linkedinUrl" render={({ field }) => (
                    <FormItem className="col-span-2"><FormLabel>LinkedIn URL</FormLabel><FormControl><Input placeholder="https://linkedin.com/in/…" {...field} /></FormControl></FormItem>
                  )} />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Pipeline Classification</p>
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={editLeadForm.control} name="priority" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="hot">🔴 Hot</SelectItem>
                          <SelectItem value="warm">🟡 Warm</SelectItem>
                          <SelectItem value="normal">🔵 Normal</SelectItem>
                          <SelectItem value="low">⚪ Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="temperature" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Temperature (1–5)</FormLabel>
                      <Select onValueChange={(v) => field.onChange(Number(v))} value={String(field.value)}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          {[1,2,3,4,5].map(n => <SelectItem key={n} value={String(n)}>{n} {"🔥".repeat(n)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="leadType" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lead Type *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="Enterprise Prospect">Enterprise Prospect</SelectItem>
                          <SelectItem value="Investor">Investor</SelectItem>
                          <SelectItem value="Government / Semi-Government">Gov / Semi-Gov</SelectItem>
                          <SelectItem value="Strategic Partner">Strategic Partner</SelectItem>
                          <SelectItem value="Consultant">Consultant</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="relationshipValue" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Relationship Value *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="Can become client">Can become client</SelectItem>
                          <SelectItem value="Can introduce client">Can introduce client</SelectItem>
                          <SelectItem value="Can influence decision">Can influence decision</SelectItem>
                          <SelectItem value="Can invest">Can invest</SelectItem>
                          <SelectItem value="Can partner">Can partner</SelectItem>
                          <SelectItem value="Low value">Low value</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="ownerId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Owner *</FormLabel>
                      <Select onValueChange={(v) => field.onChange(Number(v))} value={String(field.value)}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select owner" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {users?.map(u => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="source" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value ?? ""}>
                        <FormControl><SelectTrigger><SelectValue placeholder="How did you meet?" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                          <SelectItem value="Referral">Referral</SelectItem>
                          <SelectItem value="Event / Conference">Event / Conference</SelectItem>
                          <SelectItem value="Cold Outreach">Cold Outreach</SelectItem>
                          <SelectItem value="Inbound">Inbound</SelectItem>
                          <SelectItem value="Partnership">Partnership</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Opportunity Details</p>
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={editLeadForm.control} name="opportunityType" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Opportunity Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value ?? ""}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="AI Solutions">AI Solutions</SelectItem>
                          <SelectItem value="Consulting">Consulting</SelectItem>
                          <SelectItem value="Investment">Investment</SelectItem>
                          <SelectItem value="Partnership">Partnership</SelectItem>
                          <SelectItem value="Product License">Product License</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="estimatedValue" render={({ field }) => (
                    <FormItem><FormLabel>Est. Value (SAR)</FormLabel><FormControl><Input type="number" placeholder="0" {...field} /></FormControl></FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="decisionRole" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Decision Role</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value ?? ""}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="Decision Maker">Decision Maker</SelectItem>
                          <SelectItem value="Influencer">Influencer</SelectItem>
                          <SelectItem value="Champion">Champion</SelectItem>
                          <SelectItem value="Gatekeeper">Gatekeeper</SelectItem>
                          <SelectItem value="End User">End User</SelectItem>
                          <SelectItem value="Unknown">Unknown</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="influenceLevel" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Influence Level</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value ?? ""}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="High">High</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Low">Low</SelectItem>
                          <SelectItem value="Unknown">Unknown</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Next Steps</p>
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={editLeadForm.control} name="nextAction" render={({ field }) => (
                    <FormItem className="col-span-2"><FormLabel>Next Action</FormLabel><FormControl><Input placeholder="e.g. Send proposal by Thursday" {...field} /></FormControl></FormItem>
                  )} />
                  <FormField control={editLeadForm.control} name="nextFollowupDate" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Follow-up Date</FormLabel>
                      <FormControl>
                        <DatePicker value={field.value} onChange={field.onChange} placeholder="Pick a date" />
                      </FormControl>
                    </FormItem>
                  )} />
                </div>
              </div>

              <FormField control={editLeadForm.control} name="notes" render={({ field }) => (
                <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea className="min-h-[80px]" {...field} /></FormControl></FormItem>
              )} />

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={updateLead.isPending}>{updateLead.isPending ? "Saving…" : "Save Changes"}</Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
