import { AlertTriangle, Truck, Building2, Activity } from "lucide-react";

const stats = [
  { label: "Active Alerts", value: "12", icon: AlertTriangle, color: "text-emergency-high" },
  { label: "Ambulances", value: "8", icon: Truck, color: "text-emergency-medium" },
  { label: "Hospitals", value: "24", icon: Building2, color: "text-emergency-low" },
  { label: "Response Rate", value: "94%", icon: Activity, color: "text-primary" },
];

const StatsBar = () => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((stat, i) => (
        <div
          key={stat.label}
          className="glass-card p-4 flex items-center gap-3 opacity-0 animate-fade-in-scale"
          style={{ animationDelay: `${i * 100}ms` }}
        >
          <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
            <stat.icon className={`w-5 h-5 ${stat.color}`} />
          </div>
          <div>
            <p className="text-xl font-bold text-foreground">{stat.value}</p>
            <p className="text-[10px] text-muted-foreground">{stat.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default StatsBar;
