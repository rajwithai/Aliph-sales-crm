import { useListReminders, useUpdateReminder, getListRemindersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Reminders() {
  const [status, setStatus] = useState<string>("pending");
  const { data: reminders, isLoading } = useListReminders({ status });
  const updateReminder = useUpdateReminder();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleUpdateStatus = (id: number, newStatus: "pending" | "done" | "snoozed" | "dismissed") => {
    updateReminder.mutate({ id, data: { status: newStatus } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRemindersQueryKey({ status }) });
        toast({ title: `Reminder marked as ${newStatus}` });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reminders</h1>
        <p className="text-muted-foreground mt-1">Manage your active alerts</p>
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
            <div className="text-center p-8 text-muted-foreground">No reminders found for this status.</div>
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
    </div>
  );
}
