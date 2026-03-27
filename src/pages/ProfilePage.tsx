import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BadgeCheck, CalendarDays, HeartPulse, Mail, ShieldPlus, Stethoscope } from "lucide-react";
import { getCurrentUser, UserProfile } from "@/lib/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { loadRescueProfile, saveRescueProfile, type RescueProfile } from "@/lib/rescueProfile";

const getInitials = (name: string | undefined) => {
  if (!name) return "RA";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const ProfilePage = () => {
  const user = useMemo<UserProfile | null>(() => getCurrentUser(), []);
  const [rescueProfile, setRescueProfile] = useState<RescueProfile>(() => loadRescueProfile());
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/");
    }
  }, [navigate, user]);

  if (!user) return null;

  const homeRoute = user.role === "doctor" ? "/doctor" : "/patient";
  const updateRescueProfile = <K extends keyof RescueProfile>(key: K, value: RescueProfile[K]) => {
    const next = { ...rescueProfile, [key]: value };
    setRescueProfile(next);
    saveRescueProfile(next);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.16),transparent_28%),radial-gradient(circle_at_bottom_right,hsl(var(--emergency-low)/0.12),transparent_24%)]" />

        <div className="relative mx-auto max-w-[1200px] px-4 py-6 lg:px-6 lg:py-8">
          <div className="glass-card flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-primary">Profile center</p>
              <h1 className="mt-1 text-2xl font-bold text-foreground">Your RapidAid profile</h1>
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
            <section className="glass-card lg:col-span-4 p-6">
              <div className="flex flex-col items-start gap-5">
                <Avatar className="h-24 w-24 border border-primary/30">
                  <AvatarFallback className="bg-primary/15 text-2xl font-bold text-primary">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Account holder</p>
                  <h2 className="mt-2 text-2xl font-bold text-foreground">{user.name}</h2>
                  <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs uppercase tracking-[0.16em] text-primary">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {user.role}
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="rounded-2xl border border-border/50 bg-secondary/35 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    <span className="text-xs uppercase tracking-[0.18em]">Email</span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-foreground">{user.email}</p>
                </div>

                <div className="rounded-2xl border border-border/50 bg-secondary/35 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <CalendarDays className="h-4 w-4" />
                    <span className="text-xs uppercase tracking-[0.18em]">Joined</span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-foreground">{new Date(user.createdAt).toLocaleString()}</p>
                </div>
              </div>
            </section>

            <section className="glass-card lg:col-span-8 p-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-3xl border border-border/50 bg-secondary/35 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary">
                      <ShieldPlus className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Role details</p>
                      <h3 className="text-lg font-semibold text-foreground">Emergency access</h3>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {user.role === "doctor"
                      ? "Clinician access is enabled for intake, triage, and hospital-linked monitoring."
                      : "Patient access is enabled for incident monitoring, SOS control, and hospital tracking."}
                  </p>
                </div>

                <div className="rounded-3xl border border-border/50 bg-secondary/35 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary">
                      <Stethoscope className="h-5 w-5 text-emergency-medium" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Identity</p>
                      <h3 className="text-lg font-semibold text-foreground">
                        {user.role === "doctor" ? "Doctor registration" : "Patient baseline"}
                      </h3>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {user.role === "doctor"
                      ? `Doctor ID: ${user.doctorId ?? "Not available"}`
                      : "Your medical notes are saved below for emergency context."}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-3xl border border-border/50 bg-secondary/30 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  {user.role === "doctor" ? "Clinician ID" : "Medical records"}
                </p>
                <div className="mt-3 rounded-2xl border border-border/50 bg-background/40 p-4 text-sm leading-6 text-foreground">
                  {user.role === "doctor" ? user.doctorId ?? "No doctor ID on file." : user.medicalRecords ?? "No medical records on file."}
                </div>
              </div>

              {user.role === "patient" && (
                <div className="mt-4 rounded-3xl border border-border/50 bg-secondary/30 p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary">
                      <HeartPulse className="h-5 w-5 text-destructive" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Rescue card</p>
                      <h3 className="text-lg font-semibold text-foreground">Emergency medical profile</h3>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <input
                      value={rescueProfile.bloodGroup}
                      onChange={(event) => updateRescueProfile("bloodGroup", event.target.value)}
                      placeholder="Blood group"
                      className="rounded-2xl border border-border/50 bg-background/40 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/40"
                    />
                    <input
                      value={rescueProfile.conditions}
                      onChange={(event) => updateRescueProfile("conditions", event.target.value)}
                      placeholder="Medical conditions"
                      className="rounded-2xl border border-border/50 bg-background/40 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/40"
                    />
                    <textarea
                      value={rescueProfile.allergies}
                      onChange={(event) => updateRescueProfile("allergies", event.target.value)}
                      rows={3}
                      placeholder="Allergies"
                      className="rounded-2xl border border-border/50 bg-background/40 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/40"
                    />
                    <textarea
                      value={rescueProfile.medications}
                      onChange={(event) => updateRescueProfile("medications", event.target.value)}
                      rows={3}
                      placeholder="Current medications"
                      className="rounded-2xl border border-border/50 bg-background/40 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/40"
                    />
                  </div>

                  <textarea
                    value={rescueProfile.emergencyNotes}
                    onChange={(event) => updateRescueProfile("emergencyNotes", event.target.value)}
                    rows={3}
                    placeholder="Emergency notes for responders"
                    className="mt-4 w-full rounded-2xl border border-border/50 bg-background/40 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary/40"
                  />
                </div>
              )}
            </section>
          </main>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
