import { useGetLeadsByStage } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";

export default function Pipeline() {
  const { data: stages, isLoading } = useGetLeadsByStage();

  if (isLoading) return <div className="p-8"><Skeleton className="h-64 w-full" /></div>;

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Pipeline</h1>
        <p className="text-muted-foreground mt-1">Stage board</p>
      </div>

      <div className="flex-1 overflow-x-auto pb-4">
        <div className="flex gap-4 min-w-max h-full">
          {stages?.map(stageGroup => (
            <div key={stageGroup.stage} className="w-80 flex flex-col bg-secondary/20 rounded-lg border border-border p-2">
              <div className="flex items-center justify-between p-2 mb-2">
                <h3 className="font-semibold text-sm uppercase tracking-wider">{stageGroup.stage}</h3>
                <Badge variant="secondary">{stageGroup.count}</Badge>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {stageGroup.leads.map(lead => (
                  <Link key={lead.id} href={`/leads/${lead.id}`}>
                    <Card className="hover:border-primary/50 transition-colors cursor-pointer border-border bg-card">
                      <CardContent className="p-3">
                        <div className="font-medium text-sm">{lead.fullName}</div>
                        <div className="text-xs text-muted-foreground">{lead.organization}</div>
                        
                        <div className="mt-2 pt-2 border-t border-border flex justify-between items-center">
                          <Badge variant="outline" className={`text-[10px] px-1 py-0 ${lead.priority === 'hot' ? 'text-red-500 border-red-500/30' : ''}`}>
                            {lead.priority}
                          </Badge>
                          <div className="text-[10px] text-muted-foreground truncate max-w-[120px]">
                            {lead.ownerName}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
