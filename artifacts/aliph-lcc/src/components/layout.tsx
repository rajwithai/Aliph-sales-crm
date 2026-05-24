import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { useTheme } from "@/components/theme-provider";
import { Link, useLocation } from "wouter";
import {
  LogOut, LayoutDashboard, Target, Users, Trello,
  CalendarClock, Bell, BarChart3, Settings, ShieldAlert, Menu, CalendarDays,
  Sun, Moon,
} from "lucide-react";
import { Button } from "./ui/button";
import { QuickAddLead } from "./quick-add-lead";
import { Dialog, DialogContent } from "./ui/dialog";
import aliphLogo from "@assets/Untitled_design_(37)_1779532712953.png";

const NAV_ITEMS = (role?: string) => [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/today", label: "Today", icon: Target },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/meetings", label: "Meetings", icon: CalendarDays },
  { href: "/pipeline", label: "Pipeline", icon: Trello },
  { href: "/followups", label: "Follow-ups", icon: CalendarClock },
  { href: "/reminders", label: "Reminders", icon: Bell },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  ...(role === "admin" ? [{ href: "/team", label: "Team", icon: ShieldAlert }] : []),
  { href: "/settings", label: "Settings", icon: Settings },
];

function NavList({ items, location, onNavigate }: {
  items: ReturnType<typeof NAV_ITEMS>;
  location: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
        return (
          <Link key={item.href} href={item.href} onClick={onNavigate}>
            <div className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}>
              <Icon className="w-4 h-4 shrink-0" />
              {item.label}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return <>{children}</>;

  const navItems = NAV_ITEMS(user.role);

  return (
    <div className="flex h-screen w-full bg-background text-foreground overflow-hidden">
      <aside className="w-64 border-r border-border bg-card hidden md:flex flex-col justify-between shrink-0">
        <div className="p-4 flex flex-col h-full">
          <div className="mb-6 px-1">
            <img
              src={aliphLogo}
              alt="Aliph Solutions"
              className="h-10 w-auto object-contain"
            />
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1.5 px-0.5">
              Command Center
            </p>
          </div>

          <NavList items={navItems} location={location} />

          <div className="pt-4 border-t border-border mt-4">
            <QuickAddLead />
          </div>

          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between px-2">
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium truncate">{user.name}</span>
              <span className="text-xs text-muted-foreground capitalize">{user.role}</span>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={logout} title="Log out">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden bg-background min-w-0">
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-card shrink-0">
          <img
            src={aliphLogo}
            alt="Aliph Solutions"
            className="h-8 w-auto object-contain"
          />
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)}>
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </header>

        <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
          <DialogContent className="sm:max-w-[280px] h-full max-h-screen p-0 m-0 ml-0 sm:ml-auto rounded-none border-l border-border bg-card flex flex-col" style={{ position: "fixed", top: 0, left: 0, height: "100vh", maxWidth: "280px" }}>
            <div className="p-4 border-b border-border pr-12">
              <img
                src={aliphLogo}
                alt="Aliph Solutions"
                className="h-8 w-auto object-contain"
              />
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">Command Center</p>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <NavList items={navItems} location={location} onNavigate={() => setMobileOpen(false)} />
            </div>

            <div className="p-3 border-t border-border space-y-3">
              <QuickAddLead />
              <div className="flex items-center justify-between px-1">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{user.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { logout(); setMobileOpen(false); }}>
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
