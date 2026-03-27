import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { SpeechRecognition } from "@capacitor-community/speech-recognition";
import { AlertTriangle, BellRing, Mic, ShieldCheck, Smartphone, Users } from "lucide-react";
import Navbar from "@/components/Navbar";
import MapView from "@/components/MapView";
import AlertCard from "@/components/AlertCard";
import HospitalSidebar from "@/components/HospitalSidebar";
import AmbulanceTracker from "@/components/AmbulanceTracker";
import StatsBar from "@/components/StatsBar";
import DashboardUserControls, { type DashboardNotification } from "@/components/DashboardUserControls";
import { mockHospitals, mockAmbulanceSteps, type EmergencyAlert } from "@/lib/mockData";
import { getCurrentUser, logout, type UserProfile } from "@/lib/auth";
import { createEmergencyAlert, ensureEmergencyAlerts, loadEmergencyAlerts, subscribeEmergencyAlerts, syncQueuedOfflineAlerts, updateEmergencyAlert } from "@/lib/emergencyAlerts";
import { INCIDENT_DESCRIPTIONS, INCIDENT_LABELS, type IncidentType } from "@/lib/motion";
import { isRealtimeAlertsEnabled, subscribeRealtimeAlerts } from "@/lib/realtimeAlerts";
import { loadRescueProfile } from "@/lib/rescueProfile";
import { loadDashboardSettings, type DashboardSettings } from "@/lib/settings";

const DEFAULT_LOCATION = {
  latitude: 28.6139,
  longitude: 77.209,
};

const CANCEL_WINDOW_SECONDS = 10;
const TRIGGER_COOLDOWN_MS = 12000;
const FALL_FREE_FALL_THRESHOLD = 4;
const FALL_IMPACT_THRESHOLD = 18;
const ACCIDENT_IMPACT_THRESHOLD = 28;
const ACCIDENT_LINEAR_THRESHOLD = 24;
const DROP_IMPACT_THRESHOLD = 22;
const DROP_LINEAR_THRESHOLD = 18;
const DROP_DELTA_THRESHOLD = 14;

const PatientDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [events, setEvents] = useState<string[]>([]);
  const [status, setStatus] = useState("Idle");
  const [tracking, setTracking] = useState(false);
  const [awaitingResponse, setAwaitingResponse] = useState(false);
  const [countdownRemaining, setCountdownRemaining] = useState<number | null>(null);
  const [pendingIncident, setPendingIncident] = useState<IncidentType | null>(null);
  const [motionAccess, setMotionAccess] = useState<"unknown" | "granted" | "denied" | "unsupported">("unknown");
  const [lastKnownLocation, setLastKnownLocation] = useState(DEFAULT_LOCATION);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [settings, setSettings] = useState<DashboardSettings>(() => loadDashboardSettings());
  const user = useMemo<UserProfile | null>(() => getCurrentUser(), []);
  const previousMagnitudeRef = useRef(0);
  const freeFallStartedAtRef = useRef<number | null>(null);
  const countdownEndsAtRef = useRef<number | null>(null);
  const countdownTimeoutRef = useRef<number | undefined>(undefined);
  const countdownIntervalRef = useRef<number | undefined>(undefined);
  const lastTriggerAtRef = useRef(0);
  const activeAlertIdRef = useRef<string | null>(null);
  const isVoiceListeningRef = useRef(false);
  const navigate = useNavigate();
  const rescueProfile = useMemo(() => loadRescueProfile(), []);
  const caregiverContacts = useMemo(
    () =>
      settings.caregiverEscalationContacts
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    [settings.caregiverEscalationContacts]
  );

  const pushEvent = (message: string) => {
    setEvents((prev) => [message, ...prev].slice(0, 50));
  };

  const syncAlerts = () => {
    setAlerts(loadEmergencyAlerts());
  };

  const queuedOfflineCount = useMemo(
    () => alerts.filter((alert) => alert.status === "Queued Offline").length,
    [alerts]
  );

  const clearCountdownTimers = () => {
    countdownEndsAtRef.current = null;

    if (countdownTimeoutRef.current) {
      window.clearTimeout(countdownTimeoutRef.current);
      countdownTimeoutRef.current = undefined;
    }

    if (countdownIntervalRef.current) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = undefined;
    }
  };

  const startVisualCountdown = () => {
    clearCountdownTimers();
    const endsAt = Date.now() + CANCEL_WINDOW_SECONDS * 1000;
    countdownEndsAtRef.current = endsAt;
    setCountdownRemaining(CANCEL_WINDOW_SECONDS);

    countdownIntervalRef.current = window.setInterval(() => {
      const remainingMs = Math.max(0, endsAt - Date.now());
      const nextRemaining = Math.ceil(remainingMs / 1000);
      setCountdownRemaining(nextRemaining);

      if (remainingMs <= 0 && countdownIntervalRef.current) {
        window.clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = undefined;
      }
    }, 1000);
  };

  const finalizeAlert = (alertId: string, onlineDescription: string, offlineDescription: string) => {
    updateEmergencyAlert(alertId, (alert) => ({
      ...alert,
      status: isOnline ? "Assigned" : "Queued Offline",
      priority: "Severe",
      timestamp: new Date(),
      description: isOnline ? onlineDescription : offlineDescription,
      dispatchChannel: isOnline ? "realtime" : "offline",
    }));
    activeAlertIdRef.current = null;
    setAwaitingResponse(false);
    setCountdownRemaining(null);
    setPendingIncident(null);
    clearCountdownTimers();
    isVoiceListeningRef.current = false;
    void SpeechRecognition.stop();
    void SpeechRecognition.removeAllListeners();
  };

  const scheduleCountdown = (alertId: string, onComplete: () => void) => {
    startVisualCountdown();
    countdownTimeoutRef.current = window.setTimeout(() => {
      onComplete();
      activeAlertIdRef.current = null;
    }, CANCEL_WINDOW_SECONDS * 1000);
    activeAlertIdRef.current = alertId;
  };

  const beginCountdown = (incident: IncidentType, description: string) => {
    if (activeAlertIdRef.current) {
      return;
    }

    const now = Date.now();
    if (now - lastTriggerAtRef.current < TRIGGER_COOLDOWN_MS) {
      return;
    }

    lastTriggerAtRef.current = now;
    const alert = createEmergencyAlert({
      patientName: user?.name ?? "Patient",
      latitude: lastKnownLocation.latitude,
      longitude: lastKnownLocation.longitude,
      description,
      priority: "Severe",
      status: "Pending",
      dispatchChannel: isOnline ? "realtime" : "offline",
    });

    setPendingIncident(incident);
    setAwaitingResponse(true);
    setStatus(`${INCIDENT_LABELS[incident]} detected. SOS will be sent in 10 seconds unless you cancel.`);
    pushEvent(`${INCIDENT_LABELS[incident]} detected. Countdown started.`);

    scheduleCountdown(alert.id, () => {
      finalizeAlert(
        alert.id,
        `${INCIDENT_LABELS[incident]} confirmed after no response for 10 seconds.`,
        `${INCIDENT_LABELS[incident]} confirmed offline after no response for 10 seconds. Alert queued on the device until signal returns.`
      );
      setStatus(
        isOnline
          ? `${INCIDENT_LABELS[incident]} confirmed. SOS sent to the emergency system.`
          : `${INCIDENT_LABELS[incident]} confirmed offline. SOS queued on the device until signal returns.`
      );
      pushEvent(
        isOnline
          ? `${INCIDENT_LABELS[incident]} confirmed and sent to SOS after 10 seconds`
          : `${INCIDENT_LABELS[incident]} confirmed offline and queued after 10 seconds`
      );
      if (settings.caregiverEscalationEnabled && caregiverContacts.length > 0) {
        pushEvent(`Caregiver escalation chain prepared for ${caregiverContacts.length} contact${caregiverContacts.length === 1 ? "" : "s"}`);
      }
    });
  };

  useEffect(() => {
    ensureEmergencyAlerts();
    syncAlerts();
    const unsubscribeLocal = subscribeEmergencyAlerts(syncAlerts);
    const unsubscribeRealtime = subscribeRealtimeAlerts((nextAlerts) => {
      setAlerts(nextAlerts);
    });

    return () => {
      unsubscribeLocal();
      unsubscribeRealtime?.();
    };
  }, []);

  useEffect(() => () => {
    clearCountdownTimers();
    void SpeechRecognition.stop();
    void SpeechRecognition.removeAllListeners();
  }, []);

  useEffect(() => {
    if (!awaitingResponse || !settings.voiceAssistEnabled) {
      isVoiceListeningRef.current = false;
      void SpeechRecognition.stop();
      void SpeechRecognition.removeAllListeners();
      return;
    }

    window.speechSynthesis?.cancel();
    window.speechSynthesis?.speak(
      new SpeechSynthesisUtterance("Emergency detected. Say I am safe to cancel or say send help to dispatch immediately.")
    );

    const startVoiceAssist = async () => {
      try {
        const availability = await SpeechRecognition.available();
        if (!availability.available) {
          if (!Capacitor.isNativePlatform()) {
            setStatus("Voice safety assist is not available in this environment. Use the on-screen buttons.");
          }
          return;
        }

        const permissions = await SpeechRecognition.checkPermissions();
        if (permissions.speechRecognition !== "granted") {
          const requested = await SpeechRecognition.requestPermissions();
          if (requested.speechRecognition !== "granted") {
            setStatus("Microphone permission was denied. Voice safety assist is unavailable.");
            return;
          }
        }

        await SpeechRecognition.removeAllListeners();
        await SpeechRecognition.addListener("partialResults", ({ matches }) => {
          const transcript = matches.join(" ").toLowerCase();

          if (transcript.includes("i'm safe") || transcript.includes("i am safe") || transcript.includes("cancel")) {
            patientRespond();
          }

          if ((transcript.includes("send help") || transcript.includes("send sos")) && activeAlertIdRef.current) {
            finalizeAlert(
              activeAlertIdRef.current,
              "Voice confirm: help requested immediately during the safety window.",
              "Voice confirm offline: help requested immediately. Alert queued on the device until signal returns."
            );
            setStatus(isOnline ? "Voice confirm received. SOS sent immediately." : "Voice confirm received. SOS queued until signal returns.");
            pushEvent("Voice confirmation dispatched SOS immediately");
          }
        });

        await SpeechRecognition.start({
          language: "en-US",
          maxResults: 3,
          prompt: "Say 'I'm safe' or 'send help'",
          partialResults: true,
          popup: false,
        });
        isVoiceListeningRef.current = true;
      } catch {
        setStatus("Voice safety assist could not start. Use the on-screen safety controls.");
      }
    };

    void startVoiceAssist();

    return () => {
      isVoiceListeningRef.current = false;
      void SpeechRecognition.stop();
      void SpeechRecognition.removeAllListeners();
    };
  }, [awaitingResponse, isOnline, settings.voiceAssistEnabled]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      const synced = syncQueuedOfflineAlerts();
      if (synced > 0) {
        setStatus(`Signal restored. ${synced} queued SOS alert${synced === 1 ? "" : "s"} sent.`);
        pushEvent(`Connectivity restored. ${synced} queued SOS alert${synced === 1 ? "" : "s"} released.`);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setStatus("Offline mode active. New SOS alerts will queue on this device until signal returns.");
      pushEvent("Network lost. SOS alerts will queue locally until connection returns.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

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

  useEffect(() => {
    if (!user || user.role !== "patient") {
      navigate("/");
      return;
    }
  }, [user, navigate]);

  useEffect(() => {
    if (!tracking || motionAccess !== "granted") {
      return;
    }

    const handleMotion = (event: DeviceMotionEvent) => {
      const gravityX = event.accelerationIncludingGravity?.x ?? 0;
      const gravityY = event.accelerationIncludingGravity?.y ?? 0;
      const gravityZ = event.accelerationIncludingGravity?.z ?? 0;
      const accelX = event.acceleration?.x ?? 0;
      const accelY = event.acceleration?.y ?? 0;
      const accelZ = event.acceleration?.z ?? 0;
      const totalMagnitude = Math.sqrt(gravityX * gravityX + gravityY * gravityY + gravityZ * gravityZ);
      const linearMagnitude = Math.sqrt(accelX * accelX + accelY * accelY + accelZ * accelZ);
      const delta = Math.abs(totalMagnitude - previousMagnitudeRef.current);
      const now = Date.now();

      previousMagnitudeRef.current = totalMagnitude;

      if (totalMagnitude < FALL_FREE_FALL_THRESHOLD) {
        freeFallStartedAtRef.current = now;
      }

      const recentlyWeightless = freeFallStartedAtRef.current !== null && now - freeFallStartedAtRef.current < 1500;

      if (recentlyWeightless && (totalMagnitude > FALL_IMPACT_THRESHOLD || linearMagnitude > FALL_IMPACT_THRESHOLD)) {
          beginCountdown("fall", INCIDENT_DESCRIPTIONS.fall);
          freeFallStartedAtRef.current = null;
          return;
      }

      if (linearMagnitude > ACCIDENT_LINEAR_THRESHOLD || totalMagnitude > ACCIDENT_IMPACT_THRESHOLD) {
        beginCountdown("accident", INCIDENT_DESCRIPTIONS.accident);
        return;
      }

      if (totalMagnitude > DROP_IMPACT_THRESHOLD || linearMagnitude > DROP_LINEAR_THRESHOLD || delta > DROP_DELTA_THRESHOLD) {
        beginCountdown("drop", INCIDENT_DESCRIPTIONS.drop);
        return;
      }

    };

    window.addEventListener("devicemotion", handleMotion);
    return () => {
      window.removeEventListener("devicemotion", handleMotion);
    };
  }, [lastKnownLocation.latitude, lastKnownLocation.longitude, motionAccess, tracking, user?.name]);

  useEffect(() => {
    if (!tracking || !("geolocation" in navigator)) {
      return;
    }

    const watcher = navigator.geolocation.watchPosition(
      (position) => {
        setLastKnownLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        setLastKnownLocation(DEFAULT_LOCATION);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 15000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watcher);
    };
  }, [tracking]);

  const requestMotionPermission = async () => {
    if (typeof window === "undefined" || typeof DeviceMotionEvent === "undefined") {
      setMotionAccess("unsupported");
      setStatus("Accelerometer access is not available on this device.");
      return false;
    }

    const MotionEventWithPermission = DeviceMotionEvent as typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<"granted" | "denied">;
    };

    if (typeof MotionEventWithPermission.requestPermission === "function") {
      const result = await MotionEventWithPermission.requestPermission();
      const granted = result === "granted";
      setMotionAccess(granted ? "granted" : "denied");
      setStatus(granted ? "Accelerometer permission granted. Monitoring is ready." : "Accelerometer permission denied.");
      return granted;
    }

    setMotionAccess("granted");
    return true;
  };

  const startTracking = async () => {
    const granted = await requestMotionPermission();
    if (!granted) {
      return;
    }

    setTracking(true);
    setStatus("Listening to accelerometer updates for accidents, drops, and falls...");
    pushEvent("Monitoring session started");
  };

  const stopTracking = () => {
    clearCountdownTimers();
    activeAlertIdRef.current = null;
    setTracking(false);
    setAwaitingResponse(false);
    setCountdownRemaining(null);
    setPendingIncident(null);
    setStatus("Paused");
    pushEvent("Monitoring session paused");
  };

  const patientRespond = () => {
    clearCountdownTimers();

    if (activeAlertIdRef.current) {
      updateEmergencyAlert(activeAlertIdRef.current, (alert) => ({
        ...alert,
        status: "Completed",
        priority: "Low",
        timestamp: new Date(),
        description: `${alert.description} User cancelled the SOS countdown and marked themselves safe.`,
      }));
    }

    activeAlertIdRef.current = null;
    setAwaitingResponse(false);
    setCountdownRemaining(null);
    setPendingIncident(null);
    setStatus("Safety confirmed. The SOS countdown was cancelled.");
    pushEvent("User cancelled the pending SOS and marked safe");
  };

  const raiseSOS = () => {
    if (activeAlertIdRef.current) {
      return;
    }

    const alert = createEmergencyAlert({
      patientName: user?.name ?? "Patient",
      latitude: lastKnownLocation.latitude,
      longitude: lastKnownLocation.longitude,
      description: "Manual SOS activated by the user. Countdown started before dispatch.",
      priority: "Severe",
      status: "Pending",
      dispatchChannel: isOnline ? "realtime" : "offline",
    });

    setPendingIncident("accident");
    setAwaitingResponse(true);
    setStatus("Manual SOS triggered. Alert will dispatch in 10 seconds unless you cancel.");
    pushEvent("Manual SOS started with a 10 second safety window");

    scheduleCountdown(alert.id, () => {
      finalizeAlert(
        alert.id,
        "Manual SOS confirmed after no cancellation during the 10 second safety window.",
        "Manual SOS confirmed offline after no cancellation during the 10 second safety window. Alert queued on the device until signal returns."
      );
      setStatus(isOnline ? "Manual SOS sent to the emergency system." : "Manual SOS queued on the device until signal returns.");
      pushEvent(isOnline ? "Manual SOS confirmed and sent to emergency services" : "Manual SOS confirmed offline and queued locally");
      if (settings.caregiverEscalationEnabled && caregiverContacts.length > 0) {
        pushEvent(`Caregiver escalation chain prepared for ${caregiverContacts.length} contact${caregiverContacts.length === 1 ? "" : "s"}`);
      }
    });
  };

  const simulateEvent = (type: IncidentType) => {
    beginCountdown(type, `Simulation: ${INCIDENT_DESCRIPTIONS[type]}`);
    setStatus(`Simulation started for ${INCIDENT_LABELS[type].toLowerCase()}.`);
    pushEvent(`Simulation started for ${INCIDENT_LABELS[type]}`);
  };

  const openSmsFallback = () => {
    const recipients = settings.emergencySmsRecipients
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    if (recipients.length === 0) {
      setStatus("Add emergency SMS recipients in Settings before using SMS fallback.");
      pushEvent("SMS fallback not started because no recipient numbers are configured");
      return;
    }

    const latestAlert = alerts[0];
    const message = [
      "RapidAid emergency alert",
      `Patient: ${user?.name ?? "Patient"}`,
      `Status: ${latestAlert?.status ?? "Emergency detected"}`,
      `Location: ${lastKnownLocation.latitude.toFixed(5)}, ${lastKnownLocation.longitude.toFixed(5)}`,
      `Time: ${new Date().toLocaleString()}`,
      latestAlert ? `Details: ${latestAlert.description}` : "Details: Manual emergency trigger",
    ].join("\n");

    window.location.href = `sms:${recipients.join(",")}?body=${encodeURIComponent(message)}`;
    pushEvent("SMS fallback opened in the device messaging app");
  };

  const signOut = () => {
    logout();
    navigate("/");
  };

  const openProfile = () => {
    navigate("/profile");
  };

  const openSettings = () => {
    navigate("/settings");
  };

  const notifications = useMemo<DashboardNotification[]>(
    () => [
      {
        id: "monitoring-status",
        title: tracking ? "Monitoring active" : "Monitoring paused",
        detail: status,
        timestamp: "Live",
        tone: awaitingResponse ? "critical" : tracking ? "success" : "default",
      },
      ...events.slice(0, 4).map((event, index) => ({
        id: `event-${index}`,
        title: "Recent activity",
        detail: event,
        timestamp: `${index + 1}m ago`,
        tone: event.toLowerCase().includes("sos") || event.toLowerCase().includes("alert") ? "critical" as const : "default" as const,
      })),
      ...alerts.slice(0, 3).map((alert, index) => ({
        id: alert.id,
        title: `${alert.patientName} - ${alert.priority}`,
        detail: `${alert.description} (${alert.status})`,
        timestamp: `${index + 2}m ago`,
        tone: alert.priority === "Severe" || alert.priority === "High" ? "critical" as const : "default" as const,
      })),
    ],
    [alerts, awaitingResponse, events, status, tracking]
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="glass-card sticky top-0 z-50 px-6 py-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground">Patient Dashboard</h1>
            <p className="text-sm text-muted-foreground">Welcome back, {user?.name ?? "Patient"}</p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={raiseSOS}
              className="rounded-full border border-destructive/45 bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground shadow-[0_10px_30px_hsl(var(--destructive)/0.25)] transition hover:bg-destructive/90"
            >
              SOS
            </button>
            <DashboardUserControls
              user={user}
              notifications={notifications}
              onLogout={signOut}
              onOpenProfile={openProfile}
              onOpenSettings={openSettings}
            />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1600px] space-y-4 p-4 lg:p-6">
        <div className={`rounded-3xl border px-4 py-3 ${isOnline ? "border-emergency-low/30 bg-emergency-low/10" : "border-primary/30 bg-primary/10"}`}>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Connectivity</p>
              <p className="text-sm font-semibold text-foreground">
                {isOnline ? "Online. SOS alerts can dispatch immediately." : "Offline mode active. SOS alerts will queue locally until signal returns."}
              </p>
              {settings.monitoringHintsEnabled && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {isRealtimeAlertsEnabled()
                    ? "Doctor and patient devices can sync through the shared realtime alert feed while signal is available."
                    : "Realtime sync is not configured yet, so this device is still running in local-only mode."} SMS fallback can hand the emergency message to the device messaging app when emergency contact numbers are configured.
                </p>
              )}
            </div>
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                Queued offline alerts: <span className="font-semibold text-foreground">{queuedOfflineCount}</span>
              </p>
              <button
                type="button"
                onClick={openSmsFallback}
                className="rounded-2xl border border-border/50 bg-background/50 px-4 py-2 text-sm font-medium text-foreground transition hover:border-primary/40"
              >
                Open SMS fallback
              </button>
            </div>
          </div>
        </div>

        <div className="glass-card p-5 lg:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-primary">Monitoring controls</p>
              <h2 className="text-xl font-semibold text-foreground">Accelerometer-based incident monitoring</h2>
              {settings.monitoringHintsEnabled && (
                <p className="max-w-2xl text-sm text-muted-foreground">
                  This now watches for accident, phone-drop, and fall-like acceleration patterns. If a dangerous event is detected, a 10 second SOS countdown starts and can be cancelled if the user is safe.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-border/50 bg-secondary/40 px-4 py-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Current status</p>
              <p className="mt-1 text-sm font-semibold text-primary">{status}</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_0.9fr]">
            <div className="rounded-3xl border border-destructive/25 bg-[linear-gradient(135deg,hsl(var(--destructive)/0.14),transparent_72%)] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.22em] text-destructive">Auto SOS window</p>
                  <h3 className="mt-1 text-lg font-semibold text-foreground">
                    {pendingIncident ? INCIDENT_LABELS[pendingIncident] : "No active incident"}
                  </h3>
                  {settings.monitoringHintsEnabled && (
                    <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                      When the countdown reaches zero, the emergency is pushed into the SOS system and appears in the clinical response queue.
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-border/50 bg-background/60 px-4 py-3 text-center">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Seconds left</p>
                  <p className="mt-1 text-3xl font-bold text-destructive">{countdownRemaining ?? "--"}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl border border-border/50 bg-secondary/30 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    Detection
                  </div>
                  {settings.monitoringHintsEnabled && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {pendingIncident ? INCIDENT_DESCRIPTIONS[pendingIncident] : "Monitoring is ready to create a timed alert if a dangerous acceleration pattern is detected."}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-border/50 bg-secondary/30 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <BellRing className="h-4 w-4 text-primary" />
                    SOS route
                  </div>
                  {settings.monitoringHintsEnabled && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Alerts are stored in the shared emergency feed. If signal is lost, they stay queued on the device and can also be handed to the SMS app as a fallback.
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-border/50 bg-secondary/30 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Users className="h-4 w-4 text-emergency-low" />
                    Caregiver chain
                  </div>
                  {settings.monitoringHintsEnabled && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {settings.caregiverEscalationEnabled
                        ? `${caregiverContacts.length} caregiver contact${caregiverContacts.length === 1 ? "" : "s"} configured for escalation support.`
                        : "Caregiver escalation is currently disabled."}
                    </p>
                  )}
                </div>
                <div className="rounded-2xl border border-border/50 bg-secondary/30 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Smartphone className="h-4 w-4 text-emergency-medium" />
                    Sensor access
                  </div>
                  {settings.monitoringHintsEnabled && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Motion access: {motionAccess}. Last location: {lastKnownLocation.latitude.toFixed(4)}, {lastKnownLocation.longitude.toFixed(4)}.
                    </p>
                  )}
                </div>
              </div>

              {awaitingResponse && (
                <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-destructive/35 bg-destructive/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">You have 10 seconds to cancel</p>
                    <p className="text-xs text-muted-foreground">Tap “I&apos;m safe” to stop the SOS if this was a false alarm.</p>
                  </div>
                  <button
                    className="rounded-2xl border border-emergency-low/35 bg-emergency-low/10 px-4 py-3 text-sm font-semibold text-foreground transition hover:border-emergency-low/55 hover:bg-emergency-low/15"
                    type="button"
                    onClick={patientRespond}
                  >
                    I&apos;m safe
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-primary/20 bg-[linear-gradient(135deg,hsl(var(--primary)/0.12),transparent_72%)] p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-primary">Safety logic</p>
              <h3 className="mt-1 text-lg font-semibold text-foreground">What the APK will do</h3>
              <div className="mt-4 space-y-3 text-sm text-muted-foreground">
                <div className="rounded-2xl border border-border/50 bg-secondary/35 p-3">
                  <div className="flex items-center gap-2 font-semibold text-foreground">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Accident detection
                  </div>
                  {settings.monitoringHintsEnabled && <p className="mt-1">High impact and sharp acceleration spikes are treated as likely collisions.</p>}
                </div>
                <div className="rounded-2xl border border-border/50 bg-secondary/35 p-3">
                  <div className="flex items-center gap-2 font-semibold text-foreground">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Fall detection
                  </div>
                  {settings.monitoringHintsEnabled && <p className="mt-1">A short free-fall pattern followed by a strong impact is treated as a possible body fall.</p>}
                </div>
                <div className="rounded-2xl border border-border/50 bg-secondary/35 p-3">
                  <div className="flex items-center gap-2 font-semibold text-foreground">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Drop detection
                  </div>
                  {settings.monitoringHintsEnabled && <p className="mt-1">Medium-to-high impact without a full crash signature is treated as a dropped device event.</p>}
                </div>
                <div className="rounded-2xl border border-border/50 bg-secondary/35 p-3">
                  <div className="flex items-center gap-2 font-semibold text-foreground">
                    <Mic className="h-4 w-4 text-primary" />
                    Voice safety assist
                  </div>
                  {settings.monitoringHintsEnabled && <p className="mt-1">{settings.voiceAssistEnabled ? "The app speaks instructions and listens for voice cancel or send-help commands during the safety window." : "Voice safety assist is currently disabled in Settings."}</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <div className="rounded-3xl border border-border/50 bg-secondary/30 p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-primary">Rescue card</p>
              <h3 className="mt-1 text-lg font-semibold text-foreground">Responder medical snapshot</h3>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-border/50 bg-background/40 p-3">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Blood group</p>
                  <p className="mt-1 text-sm text-foreground">{rescueProfile.bloodGroup || "Not added"}</p>
                </div>
                <div className="rounded-2xl border border-border/50 bg-background/40 p-3">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Conditions</p>
                  <p className="mt-1 text-sm text-foreground">{rescueProfile.conditions || "Not added"}</p>
                </div>
                <div className="rounded-2xl border border-border/50 bg-background/40 p-3">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Allergies</p>
                  <p className="mt-1 text-sm text-foreground">{rescueProfile.allergies || "Not added"}</p>
                </div>
                <div className="rounded-2xl border border-border/50 bg-background/40 p-3">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Medications</p>
                  <p className="mt-1 text-sm text-foreground">{rescueProfile.medications || "Not added"}</p>
                </div>
              </div>
              <div className="mt-3 rounded-2xl border border-border/50 bg-background/40 p-3">
                <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Emergency notes</p>
                <p className="mt-1 text-sm text-foreground">{rescueProfile.emergencyNotes || "No notes added yet."}</p>
              </div>
            </div>

            <div className="rounded-3xl border border-border/50 bg-secondary/30 p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-primary">Escalation path</p>
              <h3 className="mt-1 text-lg font-semibold text-foreground">Rural smart fallback mode</h3>
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border border-border/50 bg-background/40 p-3 text-sm text-foreground">
                  Primary channel: {isRealtimeAlertsEnabled() && isOnline ? "Realtime doctor sync" : isOnline ? "Realtime unavailable, local dispatch only" : "Offline queue"}
                </div>
                <div className="rounded-2xl border border-border/50 bg-background/40 p-3 text-sm text-foreground">
                  Secondary channel: {settings.emergencySmsRecipients ? "SMS fallback ready" : "SMS fallback not configured"}
                </div>
                <div className="rounded-2xl border border-border/50 bg-background/40 p-3 text-sm text-foreground">
                  Escalation chain: {settings.caregiverEscalationEnabled ? `${caregiverContacts.length} caregiver contact${caregiverContacts.length === 1 ? "" : "s"}` : "Disabled"}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-3">
            <div className="rounded-3xl border border-primary/20 bg-[linear-gradient(135deg,hsl(var(--primary)/0.14),transparent_65%)] p-4">
              <div className="mb-4">
                <p className="text-xs uppercase tracking-[0.22em] text-primary">Live tracking</p>
                <h3 className="mt-1 text-lg font-semibold text-foreground">Monitoring session</h3>
                {settings.monitoringHintsEnabled && <p className="mt-1 text-sm text-muted-foreground">Control whether motion monitoring is actively running on this device.</p>}
              </div>
              <div className="grid gap-3">
                <button
                  className="rounded-2xl border border-primary/40 bg-primary/15 px-4 py-4 text-left transition hover:border-primary/60 hover:bg-primary/20"
                  type="button"
                  onClick={() => void startTracking()}
                >
                  <span className="block text-sm font-semibold text-foreground">Start monitoring</span>
                  {settings.monitoringHintsEnabled && <span className="mt-1 block text-xs text-muted-foreground">Request accelerometer access and begin incident detection.</span>}
                </button>
                <button
                  className="rounded-2xl border border-border/50 bg-secondary/70 px-4 py-4 text-left transition hover:border-primary/30 hover:bg-secondary"
                  type="button"
                  onClick={stopTracking}
                >
                  <span className="block text-sm font-semibold text-foreground">Pause monitoring</span>
                  {settings.monitoringHintsEnabled && <span className="mt-1 block text-xs text-muted-foreground">Temporarily stop background incident detection.</span>}
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-destructive/20 bg-[linear-gradient(135deg,hsl(var(--destructive)/0.16),transparent_70%)] p-4">
              <div className="mb-4">
                <p className="text-xs uppercase tracking-[0.22em] text-destructive">Emergency response</p>
                <h3 className="mt-1 text-lg font-semibold text-foreground">Critical actions</h3>
                {settings.monitoringHintsEnabled && <p className="mt-1 text-sm text-muted-foreground">Use these when immediate help is needed or when you need to dismiss a false alarm.</p>}
              </div>
              <div className="grid gap-3">
                <button
                  className="rounded-2xl border border-destructive/40 bg-destructive/15 px-4 py-4 text-left transition hover:border-destructive/60 hover:bg-destructive/20"
                  type="button"
                  onClick={raiseSOS}
                >
                  <span className="block text-sm font-semibold text-foreground">SOS</span>
                  {settings.monitoringHintsEnabled && <span className="mt-1 block text-xs text-muted-foreground">Start a manual 10 second SOS countdown.</span>}
                </button>
                <button
                  className="rounded-2xl border border-emergency-low/30 bg-emergency-low/10 px-4 py-4 text-left transition hover:border-emergency-low/50 hover:bg-emergency-low/15"
                  type="button"
                  onClick={patientRespond}
                >
                  <span className="block text-sm font-semibold text-foreground">I&apos;m safe</span>
                  {settings.monitoringHintsEnabled && <span className="mt-1 block text-xs text-muted-foreground">Cancel the countdown and mark the event as a false alarm.</span>}
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-emergency-medium/20 bg-[linear-gradient(135deg,hsl(var(--emergency-medium)/0.14),transparent_70%)] p-4">
              <div className="mb-4">
                <p className="text-xs uppercase tracking-[0.22em] text-emergency-medium">Testing tools</p>
                <h3 className="mt-1 text-lg font-semibold text-foreground">Simulation panel</h3>
                {settings.monitoringHintsEnabled && <p className="mt-1 text-sm text-muted-foreground">Trigger sample events to preview alert handling and escalation flow.</p>}
              </div>
              <div className="grid gap-3">
                <button
                  className="rounded-2xl border border-emergency-medium/35 bg-emergency-medium/10 px-4 py-4 text-left transition hover:border-emergency-medium/55 hover:bg-emergency-medium/15"
                  type="button"
                  onClick={() => simulateEvent("accident")}
                >
                  <span className="block text-sm font-semibold text-foreground">Simulate accident</span>
                  {settings.monitoringHintsEnabled && <span className="mt-1 block text-xs text-muted-foreground">Preview a high-impact collision countdown.</span>}
                </button>
                <button
                  className="rounded-2xl border border-emergency-medium/35 bg-secondary/60 px-4 py-4 text-left transition hover:border-emergency-medium/55 hover:bg-secondary"
                  type="button"
                  onClick={() => simulateEvent("fall")}
                >
                  <span className="block text-sm font-semibold text-foreground">Simulate fall</span>
                  {settings.monitoringHintsEnabled && <span className="mt-1 block text-xs text-muted-foreground">Preview a fall/drop auto-SOS countdown.</span>}
                </button>
              </div>
            </div>
          </div>
        </div>

        <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

        {activeTab === "dashboard" && (
          <>
            <StatsBar />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-3">
                <h3 className="px-1 text-sm font-semibold text-foreground">Emergency Alerts</h3>
                {alerts.map((alert, index) => (
                  <AlertCard key={alert.id} alert={alert} index={index} />
                ))}
              </div>

              <div className="space-y-4 lg:col-span-6">
                <div className="h-[420px]">
                  <MapView alerts={alerts} hospitals={mockHospitals} />
                </div>
                <AmbulanceTracker steps={mockAmbulanceSteps} />
              </div>

              <div className="lg:col-span-3">
                <HospitalSidebar hospitals={mockHospitals} />
              </div>
            </div>
          </>
        )}

        {activeTab === "alerts" && (
          <div className="mx-auto max-w-2xl space-y-3">
            <h2 className="text-lg font-semibold text-foreground">All Alerts</h2>
            {alerts.map((alert, index) => (
              <AlertCard key={alert.id} alert={alert} index={index} />
            ))}
          </div>
        )}

        {activeTab === "hospitals" && (
          <div className="mx-auto max-w-2xl">
            <HospitalSidebar hospitals={mockHospitals} />
          </div>
        )}
      </main>
    </div>
  );
};

export default PatientDashboard;
