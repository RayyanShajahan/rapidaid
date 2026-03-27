import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipboardPlus, HeartPulse, ShieldCheck, Stethoscope } from "lucide-react";
import { registerUser } from "@/lib/auth";

const roleCards = [
  {
    title: "Patient onboarding",
    description: "Capture records once, then continue into the same monitoring and emergency-response dashboard.",
    icon: HeartPulse,
  },
  {
    title: "Doctor onboarding",
    description: "Create clinician access for live case intake, map monitoring, and hospital-linked triage workflows.",
    icon: Stethoscope,
  },
];

const inputClassName =
  "mt-2 w-full rounded-xl border border-border/60 bg-secondary/60 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/20";

const Signup = () => {
  const [role, setRole] = useState<"patient" | "doctor">("patient");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [medicalRecords, setMedicalRecords] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name || !email || !password) {
      setMessage("Please fill all required fields.");
      return;
    }

    if (role === "doctor" && !doctorId) {
      setMessage("Doctor ID is required for doctors.");
      return;
    }

    if (role === "patient" && !medicalRecords) {
      setMessage("Please provide basic medical records.");
      return;
    }

    const userId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const result = registerUser({
      id: userId,
      name,
      email,
      password,
      role,
      doctorId: role === "doctor" ? doctorId : undefined,
      medicalRecords: role === "patient" ? medicalRecords : undefined,
      createdAt: new Date().toISOString(),
    });

    if (!result.success) {
      setMessage(result.message);
      return;
    }

    setMessage("Signup successful. Redirecting to login...");
    setTimeout(() => navigate("/"), 900);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.18),transparent_30%),radial-gradient(circle_at_bottom_right,hsl(var(--emergency-low)/0.12),transparent_26%)]" />

        <div className="relative px-4 py-4 lg:px-6">
          <div className="glass-card px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-primary">RapidAid Enrollment</p>
              <h1 className="text-lg font-bold text-foreground">Create access for the emergency response network</h1>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-emergency-low/20 bg-emergency-low/10 px-3 py-1.5 text-xs text-emergency-low">
              <ShieldCheck className="h-3.5 w-3.5" />
              Unified patient and doctor onboarding
            </div>
          </div>
        </div>

        <main className="relative mx-auto grid max-w-[1600px] gap-4 px-4 pb-8 pt-2 lg:grid-cols-12 lg:px-6 lg:pb-12">
          <section className="glass-card lg:col-span-7 p-6 lg:p-8">
            <div className="max-w-2xl space-y-6">
              <div className="space-y-3">
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-muted-foreground">Patient dashboard design system</p>
                <h2 className="text-4xl font-bold leading-tight text-foreground lg:text-5xl">
                  Set up an account inside the same live-response interface.
                </h2>
                <p className="max-w-xl text-sm leading-6 text-muted-foreground lg:text-base">
                  The sign up experience now follows the same glass-card layout and emergency operations tone as the rest of the app.
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {roleCards.map((card, index) => (
                  <div
                    key={card.title}
                    className="glass-card p-5 opacity-0 animate-fade-in-scale"
                    style={{ animationDelay: `${index * 90}ms` }}
                  >
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-secondary">
                      <card.icon className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground">{card.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{card.description}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-border/50 bg-secondary/30 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary">
                    <ClipboardPlus className="h-5 w-5 text-emergency-medium" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">What we collect</p>
                    <p className="text-sm text-muted-foreground">
                      Patients add baseline medical records. Doctors add their clinician ID. Everything else is shared onboarding.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="glass-card lg:col-span-5 p-6 lg:p-8">
            <div className="mb-6">
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Enrollment form</p>
              <h2 className="mt-2 text-2xl font-bold text-foreground">Sign Up</h2>
              <p className="mt-2 text-sm text-muted-foreground">Create a RapidAid account and continue into the same dashboard family.</p>
            </div>

            <form onSubmit={onSubmit} className="space-y-5">
              <div>
                <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Role</label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole("patient")}
                    className={`rounded-2xl border px-4 py-3 text-left transition ${
                      role === "patient"
                        ? "border-primary/50 bg-primary/10 text-foreground"
                        : "border-border/50 bg-secondary/40 text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    <p className="text-sm font-semibold">Patient</p>
                    <p className="mt-1 text-xs">Monitoring and SOS access</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("doctor")}
                    className={`rounded-2xl border px-4 py-3 text-left transition ${
                      role === "doctor"
                        ? "border-primary/50 bg-primary/10 text-foreground"
                        : "border-border/50 bg-secondary/40 text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    <p className="text-sm font-semibold">Doctor</p>
                    <p className="mt-1 text-xs">Clinical intake and triage</p>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className={inputClassName} placeholder="Full name" />
              </div>

              <div>
                <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Email</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className={inputClassName} placeholder="you@example.com" />
              </div>

              <div>
                <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Password</label>
                <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" className={inputClassName} placeholder="Password" />
              </div>

              {role === "doctor" && (
                <div>
                  <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Doctor ID</label>
                  <input value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={inputClassName} placeholder="HOSP-1234" />
                </div>
              )}

              {role === "patient" && (
                <div>
                  <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Medical Records</label>
                  <textarea
                    value={medicalRecords}
                    onChange={(e) => setMedicalRecords(e.target.value)}
                    className={`${inputClassName} min-h-28 resize-none`}
                    placeholder="e.g., allergies, chronic conditions, medications"
                  />
                </div>
              )}

              <button type="submit" className="btn btn-primary w-full justify-center">
                Create account
              </button>

              {message && (
                <div className="rounded-xl border border-border/50 bg-secondary/50 px-4 py-3 text-sm text-foreground">
                  {message}
                </div>
              )}

              <div className="rounded-2xl border border-border/50 bg-secondary/30 p-4 text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link to="/" className="font-medium text-primary transition hover:text-primary/80">
                  Login
                </Link>
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
};

export default Signup;
