import { Building2, Bed } from "lucide-react";
import type { Hospital } from "@/lib/mockData";

interface HospitalSidebarProps {
  hospitals: Hospital[];
}

const availabilityStyles: Record<string, string> = {
  Available: "text-emergency-low bg-emergency-low/10",
  Busy: "text-emergency-medium bg-emergency-medium/10",
  Full: "text-emergency-high bg-emergency-high/10",
};

const HospitalSidebar = ({ hospitals }: HospitalSidebarProps) => {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground px-1">Nearby Hospitals</h3>
      {hospitals.map((hospital, i) => (
        <div
          key={hospital.id}
          className="glass-card p-4 space-y-2 opacity-0 animate-slide-up cursor-pointer hover:border-primary/30 transition-colors"
          style={{ animationDelay: `${i * 100}ms` }}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
                <Building2 className="w-4 h-4 text-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{hospital.name}</p>
                <p className="text-[10px] text-muted-foreground">{hospital.distance}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Bed className="w-3 h-3" />
              <span>{hospital.beds} beds</span>
            </div>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${availabilityStyles[hospital.availability]}`}>
              {hospital.availability}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default HospitalSidebar;
