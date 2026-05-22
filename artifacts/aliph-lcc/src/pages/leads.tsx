import { useListLeads } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function Leads() {
  const [search, setSearch] = useState("");
  const { data: leads, isLoading } = useListLeads({ search });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "hot": return "bg-red-500/20 text-red-500 hover:bg-red-500/30";
      case "warm": return "bg-amber-500/20 text-amber-500 hover:bg-amber-500/30";
      case "normal": return "bg-blue-500/20 text-blue-500 hover:bg-blue-500/30";
      case "low": return "bg-gray-500/20 text-gray-500 hover:bg-gray-500/30";
      default: return "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
          <p className="text-muted-foreground mt-1">Manage your active opportunities</p>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <Input 
            placeholder="Search leads..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full md:w-64"
          />
          <Button asChild>
            <Link href="/leads/new">New Lead</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4">
        {isLoading ? (
          [1,2,3].map(i => <Skeleton key={i} className="h-24 w-full" />)
        ) : leads?.length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">No leads found.</div>
        ) : (
          leads?.map(lead => (
            <Link key={lead.id} href={`/leads/${lead.id}`}>
              <Card className="hover:bg-secondary/50 transition-colors cursor-pointer border-border">
                <CardContent className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-lg">{lead.fullName}</span>
                      <span className="text-muted-foreground">@ {lead.organization}</span>
                      {lead.hasWarnings && <AlertCircle className="w-4 h-4 text-amber-500" />}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">{lead.role}</div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm">
                    <div className="hidden md:block text-muted-foreground">{lead.stage}</div>
                    <Badge variant="secondary" className={getPriorityColor(lead.priority)}>
                      {lead.priority}
                    </Badge>
                    <div className="flex gap-1 text-primary">
                      {Array.from({ length: lead.temperature }).map((_, i) => (
                        <div key={i} className="w-2 h-2 rounded-full bg-primary" />
                      ))}
                      {Array.from({ length: 5 - lead.temperature }).map((_, i) => (
                        <div key={i} className="w-2 h-2 rounded-full bg-primary/20" />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
