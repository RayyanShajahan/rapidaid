import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, Clock3, MapPinned, ShieldAlert, Stethoscope, TimerReset } from "lucide-react";
import { getCurrentUser, logout, UserProfile } from "@/lib/auth";
import { mockHospitals, type EmergencyAlert } from "@/lib/mockData";
import DashboardUserControls, { type DashboardNotification } from "@/components/DashboardUserControls";
import MapView from "@/components/MapView";
import HospitalSidebar from "@/components/HospitalSidebar";
import { ensureEmergencyAlerts, loadEmergencyAlerts, subscribeEmergencyAlerts, updateEmergencyAlert } from "@/lib/emergencyAlerts";
import { isRealtimeAlertsEnabled, subscribeRealtimeAlerts } from "@/lib/realtimeAlerts";

const distanceBetween = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const priorityStyles: Record<EmergencyAlert["priority"], string> = {
  Severe: "text-destructive bg-destructive/10 border-destructive/20",
  High: "text-emergency-high bg-emergency-high/10 border-emergency-high/20",
  Medium: "text-emergency-medium bg-emergency-medium/10 border-emergency-medium/20",
  Low: "text-muted-foreground bg-secondary/80 border-border/50",
};

const statusStyles: Record<EmergencyAlert["status"], string> = {
  Pending: "text-emergency-high",
  "Queued Offline": "text-primary",
  Assigned: "text-emergency-medium",
  Completed: "text-emergency-low",
};

const DoctorDashboard = () => {
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const user = useMemo<UserProfile | null>(() => getCurrentUser(), []);
  const navigate = useNavigate();

  useEffect(() => {
    ensureEmergencyAlerts();
    setAlerts(loadEmergencyAlerts());
    const unsubscribeLocal = subscribeEmergencyAlerts(() => {
      setAlerts(loadEmergencyAlerts());
    });
    const unsubscribeRealtime = subscribeRealtimeAlerts((nextAlerts) => {
      setAlerts(nextAlerts);
    });

    return () => {
      unsubscribeLocal();
      unsubscribeRealtime?.();
    };
  }, []);

  useEffect(() => {
    alerts.forEach((alert) => {
      if (!alert.doctorViewedAt && (alert.status === "Assigned" || alert.status === "Queued Offline")) {
        updateEmergencyAlert(alert.id, (currentAlert) => ({
          ...currentAlert,
          doctorViewedAt: new Date(),
        }));
      }
    });
  }, [alerts]);

  useEffect(() => {
    if (!user || user.role !== "doctor") {
      navigate("/");
      return;
    }
  }, [user, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const openProfile = () => {
    navigate("/profile");
  };

  const openSettings = () => {
    navigate("/settings");
  };

  const homeHospital = mockHospitals[0];
  const patientETA = alerts
    .map((alert) => {
      const dist = distanceBetween(alert.latitude, alert.longitude, homeHospital.latitude, homeHospital.longitude);
      const etaMinutes = Math.max(2, Math.round((dist / 50) * 60));
      return { ...alert, dist, etaMinutes };
    })
    .sort((a, b) => a.etaMinutes - b.etaMinutes);

  const statCards = [
    { label: "Incoming cases", value: alerts.length, icon: Activity, color: "text-primary" },
    { label: "Critical now", value: alerts.filter((a) => a.priority === "Severe").length, icon: ShieldAlert, color: "text-destructive" },
    { label: "Avg ETA", value: `${Math.round(patientETA.reduce((sum, alert) => sum + alert.etaMinutes, 0) / Math.max(patientETA.length, 1))} min`, icon: TimerReset, color: "text-emergency-medium" },
    { label: "Hospitals linked", value: mockHospitals.length, icon: MapPinned, color: "text-emergency-low" },
  ];

  const nextArrival = patientETA[0];
  const notifications = useMemo<DashboardNotification[]>(
    () => [
      {
        id: "doctor-summary",
        title: "Clinical intake online",
        detail: `${alerts.length} active cases are being monitored from ${homeHospital.name}.`,
        timestamp: "Live",
        tone: "success",
      },
      ...patientETA.slice(0, 4).map((alert, index) => ({
        id: `doctor-${alert.id}`,
        title: `${alert.patientName} arriving in ${alert.etaMinutes} min`,
        detail: `${alert.priority} priority - ${alert.description}${alert.doctorViewedAt ? " - viewed by doctor" : " - awaiting doctor view"}`,
        timestamp: `${index + 1}m ago`,
        tone: alert.priority === "Severe" || alert.priority === "High" ? "critical" as const : "default" as const,
      })),
    ],
    [alerts.length, homeHospital.name, patientETA]
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="glass-card sticky top-0 z-50 px-6 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground">Doctor Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Dr. {user?.name || "Doctor"} - ID: {user?.doctorId || "N/A"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-full border border-border/50 bg-secondary/60 px-3 py-1.5 text-xs text-muted-foreground">
              {isRealtimeAlertsEnabled() ? `Realtime hub: ${homeHospital.name}` : `Local hub: ${homeHospital.name}`}
            </div>
            <DashboardUserControls
              user={user}
              notifications={notifications}
              onLogout={handleLogout}
              onOpenProfile={openProfile}
              onOpenSettings={openSettings}
            />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1600px] space-y-4 p-4 lg:p-6">
        <div className="glass-card p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.24em] text-primary">Live intake overview</p>
              <h2 className="text-2xl font-bold text-foreground">Active patient response board</h2>
              <p className="max-w-2xl text-sm text-muted-foreground">
                This mirrors the patient dashboard styling while giving clinicians a map-first triage workspace with ETA and hospital context.
              </p>
            </div>

            {nextArrival && (
              <div className="rounded-2xl border border-emergency-medium/20 bg-emergency-medium/10 px-4 py-3 text-sm">
                <p className="text-xs uppercase tracking-[0.2em] text-emergency-medium">Next likely arrival</p>
                <p className="mt-1 font-semibold text-foreground">{nextArrival.patientName}</p>
                <p className="text-muted-foreground">{nextArrival.etaMinutes} min away from {homeHospital.name}</p>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statCards.map((stat, index) => (
            <div
              key={stat.label}
              className="glass-card p-4 flex items-center gap-3 opacity-0 animate-fade-in-scale"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{stat.value}</p>
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-3">
            <h3 className="px-1 text-sm font-semibold text-foreground">Priority Queue</h3>
            {patientETA.map((alert, index) => (
              <div
                key={alert.id}
                className="glass-card space-y-3 p-4 opacity-0 animate-slide-up"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{alert.patientName}</p>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${priorityStyles[alert.priority]}`}>
                        {alert.priority}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{alert.description}</p>
                  </div>
                  <Stethoscope className="h-4 w-4 text-primary" />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-secondary/60 p-3">
                    <p className="text-muted-foreground">Distance</p>
                    <p className="mt-1 font-semibold text-foreground">{alert.dist.toFixed(1)} km</p>
                  </div>
                  <div className="rounded-xl bg-secondary/60 p-3">
                    <p className="text-muted-foreground">ETA</p>
                    <p className="mt-1 font-semibold text-foreground">{alert.etaMinutes} min</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className={statusStyles[alert.status]}>{alert.status}</span>
                  <span className="text-muted-foreground">
                    {alert.latitude.toFixed(3)}, {alert.longitude.toFixed(3)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Channel: {alert.dispatchChannel ?? "local"}</span>
                  <span>{alert.doctorViewedAt ? "Doctor viewed" : "Awaiting doctor view"}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 lg:col-span-6">
            <div className="glass-card p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Patient heatmap</h3>
                  <p className="text-sm text-muted-foreground">Shared live map view for incident clustering and hospital proximity.</p>
                </div>
                <div className="rounded-full border border-border/50 bg-secondary/50 px-3 py-1.5 text-xs text-muted-foreground">
                  {homeHospital.name}
                </div>
              </div>
              <div className="mt-3 h-[420px]">
                <MapView alerts={alerts} hospitals={mockHospitals} />
              </div>
            </div>

            <div className="glass-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Arrival timeline</h3>
                  <p className="text-sm text-muted-foreground">Fast scan of who needs prep first.</p>
                </div>
                <Clock3 className="h-5 w-5 text-primary" />
              </div>

              <div className="mt-4 space-y-3">
                {patientETA.map((alert, index) => (
                  <div
                    key={`${alert.id}-timeline`}
                    className="flex items-center justify-between rounded-2xl border border-border/50 bg-secondary/30 px-4 py-3 opacity-0 animate-slide-up"
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
                        <span className="text-sm font-semibold text-foreground">{index + 1}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{alert.patientName}</p>
                        <p className="text-xs text-muted-foreground">{alert.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-foreground">{alert.etaMinutes} min</p>
                      <p className={`text-xs ${statusStyles[alert.status]}`}>{alert.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-3">
            <HospitalSidebar hospitals={mockHospitals} />

            <div className="glass-card space-y-3 p-4">
              <h3 className="text-sm font-semibold text-foreground">Shift notes</h3>
              <div className="rounded-2xl border border-border/50 bg-secondary/40 p-4 text-sm text-muted-foreground">
                Severe cases should be routed to trauma prep immediately if ETA drops below 10 minutes.
              </div>
              <div className="rounded-2xl border border-border/50 bg-secondary/40 p-4 text-sm text-muted-foreground">
                Patient map updates and hospital capacity are synced to the same live incident feed used in the patient experience.
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DoctorDashboard;
