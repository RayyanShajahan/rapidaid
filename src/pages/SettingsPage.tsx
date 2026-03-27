import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BellRing, MessageSquareWarning, Mic, MoonStar, ShieldCheck, Siren, SlidersHorizontal, SunMedium, Volume2 } from "lucide-react";
import { getCurrentUser, type UserProfile } from "@/lib/auth";
import {
  applyThemeMode,
  loadDashboardSettings,
  playNotificationPreview,
  saveDashboardSettings,
  type DashboardSettings,
  type ThemeMode,
} from "@/lib/settings";

const SettingsPage = () => {
  const user = useMemo<UserProfile | null>(() => getCurrentUser(), []);
  const navigate = useNavigate();
  const [settings, setSettings] = useState<DashboardSettings>(() => loadDashboardSettings());

  useEffect(() => {
    if (!user) {
      navigate("/");
    }
  }, [navigate, user]);

  useEffect(() => {
    saveDashboardSettings(settings);
    applyThemeMode(settings.theme);
  }, [settings]);

  if (!user) return null;

  const homeRoute = user.role === "doctor" ? "/doctor" : "/patient";

  const updateSetting = <K extends keyof DashboardSettings>(key: K, value: DashboardSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const selectTheme = (theme: ThemeMode) => {
    updateSetting("theme", theme);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.16),transparent_28%),radial-gradient(circle_at_bottom_right,hsl(var(--emergency-low)/0.12),transparent_24%)]" />

        <div className="relative mx-auto max-w-[1100px] px-4 py-6 lg:px-6 lg:py-8">
          <div className="glass-card flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-primary">Preferences</p>
              <h1 className="mt-1 text-2xl font-bold text-foreground">Dashboard settings</h1>
            </div>
            <button
              type="button"
              onClick={() => navigate(homeRoute)}
              className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-secondary/50 px-4 py-2 text-sm text-foreground transition hover:border-primary/40"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to dashboard
            </button>
          </div>

          <main className="mt-4 grid gap-4 lg:grid-cols-12">
            <section className="glass-card p-6 lg:col-span-4">
              <div className="space-y-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15">
                  <SlidersHorizontal className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">Control your workspace</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    These settings are now stored locally, so they stay active when you leave and return to the page.
                  </p>
                </div>
              </div>
            </section>

            <section className="glass-card space-y-4 p-6 lg:col-span-8">
              <div className="rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-foreground">
                      {settings.theme === "dark" ? <MoonStar className="h-4 w-4 text-primary" /> : <SunMedium className="h-4 w-4 text-primary" />}
                      <h3 className="text-lg font-semibold">Theme mode</h3>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">Switch the full dashboard between dark and light appearance.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-secondary/50 p-1">
                    <button
                      type="button"
                      onClick={() => selectTheme("dark")}
                      className={`rounded-xl px-4 py-2 text-sm transition ${settings.theme === "dark" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      Dark
                    </button>
                    <button
                      type="button"
                      onClick={() => selectTheme("light")}
                      className={`rounded-xl px-4 py-2 text-sm transition ${settings.theme === "light" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      Light
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-foreground">
                      <BellRing className="h-4 w-4 text-primary" />
                      <h3 className="text-lg font-semibold">In-app notifications</h3>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">Show incident updates inside the dashboard bell menu and badge count.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting("notificationsEnabled", !settings.notificationsEnabled)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${settings.notificationsEnabled ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    {settings.notificationsEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-foreground">
                      <Volume2 className="h-4 w-4 text-emergency-medium" />
                      <h3 className="text-lg font-semibold">Notification sound</h3>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">Play a soft preview tone when you open notifications and sounds are enabled.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting("notificationSoundEnabled", !settings.notificationSoundEnabled)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${settings.notificationSoundEnabled ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    {settings.notificationSoundEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>

                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="text-sm text-muted-foreground">Volume: {settings.notificationVolume}%</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={settings.notificationVolume}
                    onChange={(event) => updateSetting("notificationVolume", Number(event.target.value))}
                    className="w-full max-w-xs accent-[hsl(var(--primary))]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => playNotificationPreview(settings.notificationVolume)}
                  disabled={!settings.notificationSoundEnabled}
                  className="mt-4 rounded-2xl border border-border/50 bg-background/40 px-4 py-2 text-sm text-foreground transition hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Play preview sound
                </button>
              </div>

              <div className="rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-foreground">
                      <ShieldCheck className="h-4 w-4 text-emergency-low" />
                      <h3 className="text-lg font-semibold">Floating panels</h3>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">Use glassy floating popovers for notifications and profile controls.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting("floatingPanelsEnabled", !settings.floatingPanelsEnabled)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${settings.floatingPanelsEnabled ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    {settings.floatingPanelsEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-foreground">
                      <SlidersHorizontal className="h-4 w-4 text-emergency-medium" />
                      <h3 className="text-lg font-semibold">Monitoring hints</h3>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">Show helper descriptions below monitoring controls and action groups.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting("monitoringHintsEnabled", !settings.monitoringHintsEnabled)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${settings.monitoringHintsEnabled ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    {settings.monitoringHintsEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <div>
                  <div className="flex items-center gap-2 text-foreground">
                    <MessageSquareWarning className="h-4 w-4 text-destructive" />
                    <h3 className="text-lg font-semibold">Emergency SMS fallback</h3>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Add one or more phone numbers separated by commas. During an offline emergency, the app can open the device SMS app with the SOS message prefilled.
                  </p>
                </div>

                <label className="mt-4 block text-sm text-muted-foreground">Recipient numbers</label>
                <textarea
                  value={settings.emergencySmsRecipients}
                  onChange={(event) => updateSetting("emergencySmsRecipients", event.target.value)}
                  rows={3}
                  placeholder="+15551234567, +15557654321"
                  className="mt-2 w-full rounded-2xl border border-border/50 bg-background/40 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/40"
                />
              </div>

              <div className="rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-foreground">
                      <Siren className="h-4 w-4 text-destructive" />
                      <h3 className="text-lg font-semibold">Caregiver escalation chain</h3>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">Configure family or caregiver contacts that should be prepared for escalation when an SOS is confirmed.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting("caregiverEscalationEnabled", !settings.caregiverEscalationEnabled)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${settings.caregiverEscalationEnabled ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    {settings.caregiverEscalationEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <textarea
                  value={settings.caregiverEscalationContacts}
                  onChange={(event) => updateSetting("caregiverEscalationContacts", event.target.value)}
                  rows={3}
                  placeholder="Mother - +15550001111, Neighbor - +15550002222"
                  className="mt-4 w-full rounded-2xl border border-border/50 bg-background/40 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/40"
                />
              </div>

              <div className="rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-foreground">
                      <Mic className="h-4 w-4 text-primary" />
                      <h3 className="text-lg font-semibold">Voice safety assist</h3>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">During the 10 second safety window, let the app speak instructions and listen for “I&apos;m safe” or “send help”.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSetting("voiceAssistEnabled", !settings.voiceAssistEnabled)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${settings.voiceAssistEnabled ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}
                  >
                    {settings.voiceAssistEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
