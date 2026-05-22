import { useGetTodayCommandCenter } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";

export default function Today() {
  const { data: todayData, isLoading } = useGetTodayCommandCenter();

  if (isLoading || !todayData) return <div className="p-8 space-y-4"><Skeleton className="h-8 w-64" /><Skeleton className="h-64 w-full" /></div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Today's Command Center</h1>
        <p className="text-muted-foreground mt-1">Your top priorities for daily execution</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-xl">Top 5 Recommended Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {todayData.topActions.length === 0 ? (
                <p className="text-muted-foreground">No critical actions identified for today.</p>
              ) : (
                todayData.topActions.map((action, i) => (
                  <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-background rounded-lg border border-border">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{action.leadName}</span>
                        <span className="text-sm text-muted-foreground">@ {action.organization}</span>
                        <Badge variant="outline" className={action.priority === "hot" ? "text-red-500 border-red-500" : ""}>
                          {action.priority}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{action.reason}</p>
                    </div>
                    <div className="mt-4 sm:mt-0 flex gap-2 items-center">
                      <span className="text-sm font-medium bg-secondary px-2 py-1 rounded">
                        {action.nextAction || "Action required"}
                      </span>
                      <Link href={`/leads/${action.leadId}`} className="text-sm text-primary hover:underline ml-2">
                        Execute &rarr;
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-amber-500 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                Due Today ({todayData.todayFollowups.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {todayData.todayFollowups.slice(0, 5).map(lead => (
                <div key={lead.id} className="text-sm flex justify-between">
                  <span className="font-medium truncate pr-2">{lead.fullName}</span>
                  <Link href={`/leads/${lead.id}`} className="text-primary hover:underline shrink-0">View</Link>
                </div>
              ))}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-red-500 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                Overdue ({todayData.overdueFollowups.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {todayData.overdueFollowups.slice(0, 5).map(lead => (
                <div key={lead.id} className="text-sm flex justify-between">
                  <span className="font-medium truncate pr-2">{lead.fullName}</span>
                  <Link href={`/leads/${lead.id}`} className="text-primary hover:underline shrink-0">View</Link>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}