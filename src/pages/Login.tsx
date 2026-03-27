import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, ShieldPlus, Siren, Stethoscope } from "lucide-react";
import { loginUser } from "@/lib/auth";

const quickStats = [
  { label: "Live monitoring", value: "24/7", icon: Activity },
  { label: "Emergency routing", value: "<2 min", icon: Siren },
  { label: "Clinician access", value: "1 tap", icon: Stethoscope },
];

const inputClassName =
  "mt-2 w-full rounded-xl border border-border/60 bg-secondary/60 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/20";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email || !password) {
      setMessage("Please enter both email and password.");
      return;
    }

    const result = loginUser({ email, password });
    if (!result.success) {
      setMessage(result.message);
      return;
    }

    setMessage("Login successful, redirecting...");

    setTimeout(() => {
      if (result.user?.role === "doctor") {
        navigate("/doctor");
      } else {
        navigate("/patient");
      }
    }, 300);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.18),transparent_32%),radial-gradient(circle_at_bottom_right,hsl(var(--emergency-low)/0.12),transparent_28%)]" />

        <div className="relative px-4 py-4 lg:px-6">
          <div className="glass-card px-6 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-primary">RapidAid Control</p>
              <h1 className="text-lg font-bold text-foreground">Secure access for patients and doctors</h1>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-emergency-low/20 bg-emergency-low/10 px-3 py-1.5 text-xs text-emergency-low">
              <ShieldPlus className="h-3.5 w-3.5" />
              Protected emergency workspace
            </div>
          </div>
        </div>

        <main className="relative mx-auto grid max-w-[1600px] gap-4 px-4 pb-8 pt-2 lg:grid-cols-12 lg:px-6 lg:pb-12">
          <section className="glass-card lg:col-span-7 p-6 lg:p-8">
            <div className="max-w-2xl space-y-6">
              <div className="space-y-3">
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-muted-foreground">Patient dashboard design system</p>
                <h2 className="text-4xl font-bold leading-tight text-foreground lg:text-5xl">
                  One emergency interface from sign-in to real-time response.
                </h2>
                <p className="max-w-xl text-sm leading-6 text-muted-foreground lg:text-base">
                  Log in to continue with the same live-monitoring, glass-panel workflow used across the patient experience.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {quickStats.map((stat, index) => (
                  <div
                    key={stat.label}
                    className="glass-card p-4 opacity-0 animate-fade-in-scale"
                    style={{ animationDelay: `${index * 80}ms` }}
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                      <stat.icon className="h-5 w-5 text-primary" />
                    </div>
                    <p className="text-xl font-bold text-foreground">{stat.value}</p>
                    <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-border/50 bg-secondary/40 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">For patients</p>
                  <p className="mt-2 text-sm text-foreground">Resume monitoring, alerts, hospital tracking, and SOS tools without leaving the same workflow.</p>
                </div>
                <div className="rounded-2xl border border-border/50 bg-secondary/40 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">For doctors</p>
                  <p className="mt-2 text-sm text-foreground">Jump straight into live case intake, map context, and incoming patient priorities.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="glass-card lg:col-span-5 p-6 lg:p-8">
            <div className="mb-6">
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Access portal</p>
              <h2 className="mt-2 text-2xl font-bold text-foreground">Login</h2>
              <p className="mt-2 text-sm text-muted-foreground">Use your registered RapidAid account to continue to the dashboard.</p>
            </div>

            <form onSubmit={onSubmit} className="space-y-5">
              <div>
                <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Email</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  className={inputClassName}
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Password</label>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  className={inputClassName}
                  placeholder="Password"
                />
              </div>

              <button className="btn btn-primary w-full justify-center gap-2" type="submit">
                Continue to dashboard
                <ArrowRight className="h-4 w-4" />
              </button>

              {message && (
                <div className="rounded-xl border border-border/50 bg-secondary/50 px-4 py-3 text-sm text-foreground">
                  {message}
                </div>
              )}

              <div className="rounded-2xl border border-border/50 bg-secondary/30 p-4 text-sm text-muted-foreground">
                New to RapidAid?{" "}
                <Link to="/signup" className="font-medium text-primary transition hover:text-primary/80">
                  Create an account
                </Link>
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
};

export default Login;
