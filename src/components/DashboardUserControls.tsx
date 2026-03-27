import { useEffect, useState } from "react";
import { Bell, ChevronDown, LogOut, Settings, UserCircle2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { UserProfile } from "@/lib/auth";
import { loadDashboardSettings, playNotificationPreview, type DashboardSettings } from "@/lib/settings";

export interface DashboardNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  tone?: "default" | "critical" | "success";
}

interface DashboardUserControlsProps {
  notifications: DashboardNotification[];
  onLogout: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  user: UserProfile | null;
}

const toneStyles: Record<NonNullable<DashboardNotification["tone"]>, string> = {
  default: "bg-primary/15 text-primary",
  critical: "bg-destructive/15 text-destructive",
  success: "bg-emergency-low/15 text-emergency-low",
};

const getInitials = (name: string | undefined) => {
  if (!name) return "RA";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const NotificationPanel = ({ notifications }: { notifications: DashboardNotification[] }) => (
  <div className="w-[320px] space-y-3">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-primary">Notifications</p>
        <h3 className="mt-1 text-base font-semibold text-foreground">Recent updates</h3>
      </div>
      <div className="rounded-full border border-border/50 bg-secondary/50 px-2.5 py-1 text-xs text-muted-foreground">
        {notifications.length} items
      </div>
    </div>

    <div className="max-h-[320px] space-y-2 overflow-auto pr-1">
      {notifications.map((notification) => (
        <div key={notification.id} className="rounded-2xl border border-border/50 bg-secondary/35 p-3">
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 h-2.5 w-2.5 rounded-full ${toneStyles[notification.tone ?? "default"]}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-foreground">{notification.title}</p>
                <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{notification.timestamp}</span>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{notification.detail}</p>
            </div>
          </div>
        </div>
      ))}
      {notifications.length === 0 && (
        <div className="rounded-2xl border border-border/50 bg-secondary/35 p-4 text-sm text-muted-foreground">
          No notifications yet.
        </div>
      )}
    </div>
  </div>
);

const DashboardUserControls = ({
  notifications,
  onLogout,
  onOpenProfile,
  onOpenSettings,
  user,
}: DashboardUserControlsProps) => {
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [settings, setSettings] = useState<DashboardSettings>(() => loadDashboardSettings());
  const notificationItems = settings.notificationsEnabled ? notifications : [];
  const notificationBadge = notificationItems.length > 9 ? "9+" : `${notificationItems.length}`;

  useEffect(() => {
    const syncSettings = () => {
      setSettings(loadDashboardSettings());
    };

    window.addEventListener("storage", syncSettings);
    window.addEventListener("focus", syncSettings);
    return () => {
      window.removeEventListener("storage", syncSettings);
      window.removeEventListener("focus", syncSettings);
    };
  }, []);

  const handleNotificationOpenChange = (open: boolean) => {
    setNotificationOpen(open);
    if (open && settings.notificationSoundEnabled && notificationItems.length > 0) {
      playNotificationPreview(settings.notificationVolume);
    }
  };

  return (
    <>
      <div className="flex items-center gap-3">
        <Popover open={notificationOpen} onOpenChange={handleNotificationOpenChange}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-border/50 bg-secondary/60 text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
            >
              <Bell className="h-5 w-5" />
              {notificationItems.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                  {notificationBadge}
                </span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className={settings.floatingPanelsEnabled ? "glass-card border-border/60 bg-card/95 p-4" : "rounded-xl border border-border/60 bg-card p-4 shadow-lg"}
          >
            <NotificationPanel notifications={notificationItems} />
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-3 rounded-full border border-border/50 bg-secondary/50 px-2 py-1.5 transition hover:border-primary/40"
            >
              <Avatar className="h-9 w-9 border border-border/50">
                <AvatarFallback className="bg-primary/15 text-sm font-semibold text-primary">
                  {getInitials(user?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="hidden text-left sm:block">
                <p className="text-sm font-medium text-foreground">{user?.name ?? "RapidAid User"}</p>
                <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{user?.role ?? "profile"}</p>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className={settings.floatingPanelsEnabled ? "glass-card w-64 border-border/60 bg-card/95 p-2" : "w-64 rounded-xl border border-border/60 bg-card p-2 shadow-lg"}
          >
            <DropdownMenuLabel className="px-3 py-2">
              <p className="text-sm font-semibold text-foreground">{user?.name ?? "RapidAid User"}</p>
              <p className="text-xs font-normal text-muted-foreground">{user?.email ?? "No email available"}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-border/60" />
            <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-foreground" onSelect={onOpenProfile}>
              <UserCircle2 className="mr-2 h-4 w-4" />
              Profile page
            </DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-foreground" onSelect={onOpenSettings}>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem className="rounded-xl px-3 py-2.5 text-destructive focus:bg-destructive/10 focus:text-destructive" onSelect={onLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
};

export default DashboardUserControls;
