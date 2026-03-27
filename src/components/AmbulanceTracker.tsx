import { Search, UserCheck, Truck, MapPin, CheckCircle2 } from "lucide-react";
import type { AmbulanceStep } from "@/lib/mockData";

interface AmbulanceTrackerProps {
  steps: AmbulanceStep[];
}

const stepIcons = [Search, UserCheck, Truck, MapPin];

const AmbulanceTracker = ({ steps }: AmbulanceTrackerProps) => {
  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Ambulance Status</h3>
        <span className="text-[10px] font-mono text-muted-foreground">AMB-2847</span>
      </div>

      <div className="relative">
        {/* Progress line */}
        <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-border" />
        <div
          className="absolute left-[15px] top-0 w-0.5 bg-primary transition-all duration-700"
          style={{
            height: `${(steps.filter(s => s.completed).length / steps.length) * 100}%`,
          }}
        />

        <div className="space-y-6 relative">
          {steps.map((step, i) => {
            const Icon = stepIcons[i];
            return (
              <div
                key={step.label}
                className="flex items-center gap-4 opacity-0 animate-slide-up"
                style={{ animationDelay: `${i * 120}ms` }}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center z-10 transition-all ${
                    step.completed
                      ? "bg-primary text-primary-foreground"
                      : step.active
                        ? "bg-primary/20 text-primary border-2 border-primary pulse-emergency"
                        : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {step.completed ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <p className={`text-sm font-medium ${
                    step.active ? "text-primary" : step.completed ? "text-foreground" : "text-muted-foreground"
                  }`}>
                    {step.label}
                  </p>
                  {step.active && (
                    <p className="text-[10px] text-primary/70 mt-0.5">ETA: 4 minutes</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AmbulanceTracker;
