import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, AlertTriangle, CheckCircle2, TrendingUp, Calendar, Users, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { useLocation } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary();
  const [, navigate] = useLocation();

  if (isLoading || !summary) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Hot Leads",
      value: summary.hotLeads,
      icon: Target,
      color: "text-red-500",
      bg: "bg-red-500/10",
      href: "/leads?priority=hot",
    },
    {
      title: "Follow-ups Due Today",
      value: summary.followupsDueToday,
      icon: Calendar,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
      href: "/followups",
    },
    {
      title: "Overdue Follow-ups",
      value: summary.overdueFollowups,
      icon: AlertTriangle,
      color: "text-destructive",
      bg: "bg-destructive/10",
      href: "/followups",
    },
    {
      title: "Meetings This Week",
      value: summary.meetingsThisWeek,
      icon: Users,
      color: "text-primary",
      bg: "bg-primary/10",
      href: "/meetings",
    },
    {
      title: "Converted Leads",
      value: summary.convertedLeads,
      icon: CheckCircle2,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      href: "/leads?stage=Converted",
    },
    {
      title: "Proposals Waiting",
      value: summary.proposalsWaiting || 0,
      icon: TrendingUp,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      href: "/leads?stage=Proposal+Sent",
    },
    {
      title: "Needs Action",
      value: summary.leadsNoAction || 0,
      icon: Activity,
      color: "text-orange-500",
      bg: "bg-orange-500/10",
      href: "/leads",
    },
    {
      title: "Total Active",
      value: summary.totalLeads,
      icon: Target,
      color: "text-purple-500",
      bg: "bg-purple-500/10",
      href: "/leads",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
          <p className="text-muted-foreground mt-1">High-level view of your pipeline</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <Card
            key={i}
            className="border-border/50 bg-card/50 hover:bg-card hover:border-border transition-all cursor-pointer group"
            onClick={() => navigate(stat.href)}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-md ${stat.bg}`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Click to view →
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </motion.div>
  );
}
