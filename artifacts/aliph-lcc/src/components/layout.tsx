import { useAuth } from "@/components/auth-provider";
import { Link, useLocation } from "wouter";
import {
  LogOut,
  LayoutDashboard,
  Target,
  Users,
  Trello,
  CalendarClock,
  Bell,
  BarChart3,
  Settings,
  ShieldAlert,
} from "lucide-react";
import { Button } from "./ui/button";
import { QuickAddLead } from "./quick-add-lead";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  if (!user) return <>{children}</>;

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/today", label: "Today", icon: Target },
    { href: "/leads", label: "Leads", icon: Users },
    { href: "/pipeline", label: "Pipeline", icon: Trello },
    { href: "/followups", label: "Follow-ups", icon: CalendarClock },
    { href: "/reminders", label: "Reminders", icon: Bell },
    { href: "/reports", label: "Reports", icon: BarChart3 },
    ...(user.role === "admin" ? [{ href: "/team", label: "Team", icon: ShieldAlert }] : []),
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      <aside className="w-64 border-r border-border bg-card flex flex-col justify-between hidden md:flex shrink-0">
        <div className="p-4 flex flex-col h-full">
          <div className="mb-8 px-2">
            <h1 className="text-xl font-bold tracking-tight text-primary">ALIPH</h1>
            <p className="text-xs text-muted-foreground uppercase tracking-widest mt-1">Command Center</p>
          </div>
          <nav className="flex-1 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
          
          <div className="pt-4 border-t border-border mt-4">
            <QuickAddLead />
          </div>

          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between px-2">
            <div className="flex flex-col">
              <span className="text-sm font-medium">{user.name}</span>
              <span className="text-xs text-muted-foreground capitalize">{user.role}</span>
            </div>
            <Button variant="ghost" size="icon" onClick={logout} title="Log out">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden bg-background">
        <div className="md:hidden flex items-center justify-between p-4 border-b border-border bg-card">
          <h1 className="text-lg font-bold text-primary">ALIPH</h1>
          <QuickAddLead />
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
