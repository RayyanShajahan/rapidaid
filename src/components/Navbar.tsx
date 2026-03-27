import { Activity, Bell, Building2 } from "lucide-react";

interface NavbarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: "dashboard", label: "Dashboard", icon: Activity },
  { id: "alerts", label: "Alerts", icon: Bell },
  { id: "hospitals", label: "Hospitals", icon: Building2 },
];

const Navbar = ({ activeTab, onTabChange }: NavbarProps) => {
  return (
    <nav className="glass-card sticky top-0 z-40 flex flex-col gap-3 border-b border-border/50 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:px-6">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center glow-red">
          <Activity className="w-4 h-4 text-primary" />
        </div>
        <span className="text-lg font-bold tracking-tight text-gradient-emergency">RapidAid</span>
      </div>

      <div className="flex items-center gap-1 bg-secondary/50 rounded-lg p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-lg"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>
      <div className="hidden items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground lg:flex">
        <Bell className="h-3.5 w-3.5 text-primary" />
        Live patient workspace
      </div>
    </nav>
  );
};

export default Navbar;
