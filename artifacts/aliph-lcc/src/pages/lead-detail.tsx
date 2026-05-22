import { useGetLead, useUpdateLeadStage } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Phone, Mail, Linkedin, MapPin, Calendar, Clock } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { getGetLeadQueryKey } from "@workspace/api-client-react";

export default function LeadDetail() {
  const { id } = useParams<{ id: string }>();
  const leadId = parseInt(id || "0");
  const queryClient = useQueryClient();
  
  const { data: lead, isLoading } = useGetLead(leadId, {
    query: {
      enabled: !!leadId,
      queryKey: getGetLeadQueryKey(leadId)
    }
  });

  const updateStage = useUpdateLeadStage({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetLeadQueryKey(leadId) })
    }
  });

  if (isLoading || !lead) return <div className="p-8"><Skeleton className="h-64 w-full" /></div>;

  return (
    <div className="space-y-6">
      {lead.hasWarnings && lead.warningMessages && lead.warningMessages.length > 0 && (
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Action Required</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4 mt-2">
              {lead.warningMessages.map((msg, i) => <li key={i}>{msg}</li>)}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{lead.fullName}</h1>
            <Badge variant="outline" className="uppercase tracking-wider">{lead.priority}</Badge>
            <Badge className="bg-primary/20 text-primary hover:bg-primary/30 border-0">
              Temp: {lead.temperature}/5
            </Badge>
          </div>
          <p className="text-xl text-muted-foreground mt-1">
            {lead.role} <span className="text-primary font-medium">@ {lead.organization}</span>
          </p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm">Edit</Button>
          <Button size="sm">Add Note</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2 border-border bg-card/50">
          <CardHeader>
            <CardTitle>Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm text-muted-foreground">Stage</span>
                <div className="font-medium">{lead.stage}</div>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Lead Type</span>
                <div className="font-medium">{lead.leadType}</div>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Relationship Value</span>
                <div className="font-medium">{lead.relationshipValue}</div>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Owner</span>
                <div className="font-medium">{lead.ownerName}</div>
              </div>
            </div>

            <div className="pt-4 border-t border-border mt-4">
              <span className="text-sm text-muted-foreground">Next Action</span>
              <div className="font-medium text-lg text-primary">{lead.nextAction || "None set"}</div>
              {lead.nextFollowupDate && (
                <div className="text-sm text-amber-500 mt-1 flex items-center gap-1">
                  <Calendar className="w-4 h-4" /> Due: {new Date(lead.nextFollowupDate).toLocaleDateString()}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border bg-card/50">
          <CardHeader>
            <CardTitle>Contact Info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {lead.email && (
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <a href={`mailto:${lead.email}`} className="text-sm hover:text-primary">{lead.email}</a>
              </div>
            )}
            {lead.phone && (
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <a href={`tel:${lead.phone}`} className="text-sm hover:text-primary">{lead.phone}</a>
              </div>
            )}
            {lead.linkedinUrl && (
              <div className="flex items-center gap-2">
                <Linkedin className="w-4 h-4 text-muted-foreground" />
                <a href={lead.linkedinUrl} target="_blank" rel="noreferrer" className="text-sm hover:text-primary">LinkedIn Profile</a>
              </div>
            )}
            {lead.city && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">{lead.city}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
