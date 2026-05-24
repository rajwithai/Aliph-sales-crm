import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateLead, getListLeadsQueryKey, useListUsers } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/components/auth-provider";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { DatePicker } from "@/components/date-picker";

const schema = z.object({
  fullName: z.string().min(1, "Name is required"),
  organization: z.string().min(1, "Organization is required"),
  role: z.string().optional().default(""),
  leadType: z.string().default("Enterprise Prospect"),
  priority: z.enum(["hot", "warm", "normal", "low"] as const),
  temperature: z.coerce.number().min(1).max(5),
  relationshipValue: z.string().default("Can become client"),
  ownerId: z.coerce.number().min(1, "Owner is required"),
  stage: z.string().default("New Contact"),
  nextAction: z.string().optional(),
  nextFollowupDate: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Valid email required").optional().or(z.literal("")),
  linkedinUrl: z.string().url("Valid URL required").optional().or(z.literal("")),
  city: z.string().optional(),
  source: z.string().optional(),
  tags: z.string().optional(),
  estimatedValue: z.coerce.number().optional(),
  notes: z.string().optional(),
  opportunityType: z.string().optional(),
  decisionRole: z.string().optional(),
  influenceLevel: z.string().optional(),
});

const REQUIRED_FIELDS = ["fullName", "organization"] as const;

export default function NewLead() {
  const { user } = useAuth();
  const { data: users } = useListUsers();
  const createLead = useCreateLead();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      organization: "",
      role: "",
      leadType: "Enterprise Prospect",
      priority: "normal",
      temperature: 3,
      relationshipValue: "Can become client",
      ownerId: user?.id || 0,
      stage: "New Contact",
      source: "Other",
      opportunityType: "Other",
      decisionRole: "Unknown",
      influenceLevel: "Unknown",
    },
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    const payload = { ...data };
    if (!payload.email) delete payload.email;
    if (!payload.linkedinUrl) delete payload.linkedinUrl;
    if (!payload.role) payload.role = "Unknown";

    createLead.mutate({ data: payload as any }, {
      onSuccess: (newLead) => {
        queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
        toast({ title: "Lead created successfully" });
        setLocation(`/leads/${newLead.id}`);
      },
      onError: () => {
        toast({ title: "Failed to create lead", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">New Lead</h1>
        <p className="text-muted-foreground mt-1">
          Only name and organization are required — fill in the rest later.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

          <Card className="border-primary/30 bg-card">
            <CardContent className="pt-5 space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold">Required</h3>
                <Badge variant="outline" className="text-primary border-primary/40 text-[10px]">2 fields</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="fullName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name <span className="text-primary">*</span></FormLabel>
                    <FormControl><Input autoFocus placeholder="e.g. Mohammed Al-Ghamdi" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="organization" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Organization <span className="text-primary">*</span></FormLabel>
                    <FormControl><Input placeholder="e.g. Saudi Aramco" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="pt-5 space-y-4">
              <h3 className="font-semibold text-muted-foreground">Quick Details <span className="text-xs font-normal">(optional — can edit later)</span></h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="role" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role / Title</FormLabel>
                    <FormControl><Input placeholder="e.g. CEO, Head of IT" {...field} /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone / WhatsApp</FormLabel>
                    <FormControl><Input placeholder="+966 5x xxx xxxx" {...field} /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" placeholder="name@company.com" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="city" render={({ field }) => (
                  <FormItem>
                    <FormLabel>City</FormLabel>
                    <FormControl><Input placeholder="e.g. Riyadh" {...field} /></FormControl>
                  </FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="pt-5 space-y-4">
              <h3 className="font-semibold text-muted-foreground">Classification <span className="text-xs font-normal">(defaults are fine — change if needed)</span></h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="priority" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                <FormField control={form.control} name="leadType" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lead Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                  </FormItem>
                )} />
                <FormField control={form.control} name="relationshipValue" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Relationship Value</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                  </FormItem>
                )} />
                <FormField control={form.control} name="ownerId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Assigned To</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value?.toString()}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select owner" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {users?.map(u => (
                          <SelectItem key={u.id} value={u.id.toString()}>{u.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardContent className="pt-5 space-y-4">
              <h3 className="font-semibold text-muted-foreground">First Impression <span className="text-xs font-normal">(optional)</span></h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="nextAction" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Next Action</FormLabel>
                    <FormControl><Input placeholder="e.g. Send company profile" {...field} /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="nextFollowupDate" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Follow-up Date</FormLabel>
                    <FormControl>
                      <DatePicker value={field.value} onChange={field.onChange} placeholder="Pick a date" />
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl><Textarea className="min-h-[80px]" placeholder="Where did you meet? What was discussed? Any context..." {...field} /></FormControl>
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setLocation("/leads")}>Cancel</Button>
            <Button type="submit" disabled={createLead.isPending} className="min-w-32">
              {createLead.isPending ? "Creating…" : "Create Lead"}
            </Button>
          </div>

        </form>
      </Form>
    </div>
  );
}
