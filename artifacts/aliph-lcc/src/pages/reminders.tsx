import { useListReminders, useUpdateReminder, useListLeads, getListRemindersQueryKey, customFetch } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock, XCircle, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

const addReminderSchema = z.object({
  leadId: z.number().min(1, "Select a lead"),
  reminderType: z.string().min(1),
  dueAt: z.string().optional(),
});

export default function Reminders() {
  const [status, setStatus] = useState<string>("pending");
  const [addOpen, setAddOpen] = useState(false);
  const { data: reminders, isLoading } = useListReminders({ status });
  const { data: leads } = useListLeads();
  const updateReminder = useUpdateReminder();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof addReminderSchema>>({
    resolver: zodResolver(addReminderSchema),
    defaultValues: { reminderType: "Follow-up call" },
  });

  const handleUpdateStatus = (id: number, newStatus: "pending" | "done" | "snoozed" | "dismissed") => {
    updateReminder.mutate({ id, data: { status: newStatus } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey({ status }) });
        toast({ title: `Reminder marked as ${newStatus}` });
      }
    });
  };

  const onAddSubmit = async (data: z.infer<typeof addReminderSchema>) => {
    try {
      await customFetch(`/api/leads/${data.leadId}/reminders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reminderType: data.reminderType, dueAt: data.dueAt || undefined }),
      });
      queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey({ status }) });
      toast({ title: "Reminder added" });
      setAddOpen(false);
      form.reset({ reminderType: "Follow-up call" });
    } catch {
      toast({ title: "Failed to add reminder", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reminders</h1>
          <p className="text-muted-foreground mt-1">Manage your active alerts</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Reminder
        </Button>
      </div>

      <Tabs value={status} onValueChange={setStatus} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="done">Done</TabsTrigger>
          <TabsTrigger value="snoozed">Snoozed</TabsTrigger>
          <TabsTrigger value="dismissed">Dismissed</TabsTrigger>
        </TabsList>

        <div className="grid gap-4">
          {isLoading ? (
            [1,2,3].map(i => <Skeleton key={i} className="h-24 w-full" />)
          ) : reminders?.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">
              No reminders found for this status.{" "}
              {status === "pending" && (
                <button onClick={() => setAddOpen(true)} className="underline text-primary hover:opacity-80">
                  Add one now
                </button>
              )}
            </div>
          ) : (
            reminders?.map(reminder => (
              <Card key={reminder.id} className="border-border">
                <CardContent className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline">{reminder.reminderType}</Badge>
                      {reminder.dueAt && (
                        <span className="text-sm text-amber-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {new Date(reminder.dueAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="font-medium text-lg">
                      <Link href={`/leads/${reminder.leadId}`} className="hover:underline">
                        {reminder.leadName}
                      </Link>
                    </div>
                    {reminder.organization && (
                      <div className="text-sm text-muted-foreground">{reminder.organization}</div>
                    )}
                  </div>
                  
                  {status === "pending" && (
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(reminder.id, "snoozed")}>
                        <Clock className="w-4 h-4 mr-1" /> Snooze
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleUpdateStatus(reminder.id, "dismissed")}>
                        <XCircle className="w-4 h-4 mr-1" /> Dismiss
                      </Button>
                      <Button size="sm" onClick={() => handleUpdateStatus(reminder.id, "done")}>
                        <CheckCircle2 className="w-4 h-4 mr-1" /> Done
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </Tabs>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Reminder</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onAddSubmit)} className="space-y-4">
              <FormField control={form.control} name="leadId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Lead *</FormLabel>
                  <Select onValueChange={(v) => field.onChange(Number(v))} value={field.value ? String(field.value) : ""}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select a lead" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {leads?.map(l => (
                        <SelectItem key={l.id} value={String(l.id)}>
                          {l.fullName} — {l.organization}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="reminderType" render={({ field }) => (
                <FormItem>
                  <FormLabel>Reminder Type *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="Follow-up call">Follow-up call</SelectItem>
                      <SelectItem value="Send proposal">Send proposal</SelectItem>
                      <SelectItem value="Schedule meeting">Schedule meeting</SelectItem>
                      <SelectItem value="Check in">Check in</SelectItem>
                      <SelectItem value="Send contract">Send contract</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="dueAt" render={({ field }) => (
                <FormItem>
                  <FormLabel>Due Date &amp; Time (optional)</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" {...field} />
                  </FormControl>
                </FormItem>
              )} />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Adding…" : "Add Reminder"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
