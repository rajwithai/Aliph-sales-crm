import { useListFollowups } from "@workspace/api-client-react";
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import { Calendar, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type FilterType = 'my'|'all'|'today'|'overdue'|'upcoming'|'hot'|'no-action';

export default function Followups() {
  const [filter, setFilter] = useState<FilterType>("my");
  const { data: followups, isLoading } = useListFollowups({ filter });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Follow-ups</h1>
        <p className="text-muted-foreground mt-1">Manage your pending actions</p>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as FilterType)} className="w-full">
        <TabsList className="mb-4 flex flex-wrap h-auto bg-card border border-border">
          <TabsTrigger value="my">My Follow-ups</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="today">Today</TabsTrigger>
          <TabsTrigger value="overdue">Overdue</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="hot">Hot Priority</TabsTrigger>
          <TabsTrigger value="no-action">No Action Set</TabsTrigger>
        </TabsList>

        <div className="grid gap-4">
          {isLoading ? (
            [1,2,3].map(i => <Skeleton key={i} className="h-20 w-full" />)
          ) : followups?.length === 0 ? (
            <div className="text-center p-8 text-muted-foreground">No follow-ups found for this filter.</div>
          ) : (
            followups?.map(item => (
              <Link key={item.leadId} href={`/leads/${item.leadId}`}>
                <Card className="hover:bg-secondary/50 transition-colors cursor-pointer border-border">
                  <CardContent className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-lg">{item.leadName}</span>
                        <span className="text-muted-foreground">@ {item.organization}</span>
                        {item.isOverdue && <Badge variant="destructive">Overdue</Badge>}
                        {item.isDueToday && <Badge className="bg-amber-500 text-black hover:bg-amber-600">Today</Badge>}
                      </div>
                      <div className="text-sm text-primary font-medium mt-1">
                        {item.nextAction || "No action specified"}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm">
                      <div className="text-muted-foreground">{item.stage}</div>
                      {item.nextFollowupDate && (
                        <div className={`flex items-center gap-1 ${item.isOverdue ? "text-red-500" : item.isDueToday ? "text-amber-500" : "text-muted-foreground"}`}>
                          <Calendar className="w-4 h-4" /> 
                          {new Date(item.nextFollowupDate).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>
      </Tabs>
    </div>
  );
}
