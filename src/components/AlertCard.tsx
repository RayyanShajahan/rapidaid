import { MapPin, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { EmergencyAlert } from "@/lib/mockData";

interface AlertCardProps {
  alert: EmergencyAlert;
  index: number;
}

const priorityVariant = {
  Severe: "destructive" as const,
  High: "high" as const,
  Medium: "medium" as const,
  Low: "low" as const,
};

const statusColors: Record<string, string> = {
  Pending: "bg-emergency-high/10 text-emergency-high border-emergency-high/20",
  "Queued Offline": "bg-primary/10 text-primary border-primary/20",
  Assigned: "bg-emergency-medium/10 text-emergency-medium border-emergency-medium/20",
  Completed: "bg-emergency-low/10 text-emergency-low border-emergency-low/20",
};

function timeAgo(date: Date) {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

const AlertCard = ({ alert, index }: AlertCardProps) => {
  return (
    <div
      className={`glass-card p-4 space-y-3 opacity-0 animate-slide-up ${
        alert.priority === "Severe" || alert.priority === "High" ? "border-l-2 border-l-emergency-high pulse-emergency" : ""
      }`}
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{alert.patientName}</span>
            <Badge variant={priorityVariant[alert.priority]}>{alert.priority}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">{alert.description}</p>
        </div>
        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${statusColors[alert.status]}`}>
          {alert.status}
        </span>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          <span>{alert.latitude.toFixed(4)}, {alert.longitude.toFixed(4)}</span>
        </div>
        <div className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          <span>{timeAgo(alert.timestamp)}</span>
        </div>
      </div>

      <div className="text-[10px] text-muted-foreground/60 font-mono">{alert.id}</div>
    </div>
  );
};

export default AlertCard;
