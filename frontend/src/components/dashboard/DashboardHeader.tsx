import { ArrowUpRight, GraduationCap, LogOut, Sparkles } from "lucide-react";
import NotificationBell from "@/components/common/NotificationBell";

interface DashboardHeaderProps {
  userName: string;
  loggingOut: boolean;
  onLogout: () => void;
}

export default function DashboardHeader({
  userName,
  loggingOut,
  onLogout,
}: DashboardHeaderProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-9">
      <div className="absolute -right-16 -top-20 size-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute -bottom-20 right-1/3 size-48 rounded-full bg-primary/5 blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-5">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
            <Sparkles size={14} />
            Your learning space
          </div>

          <div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Welcome back, {userName}!
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
              Keep learning, explore new skills and make progress toward your
              goals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center gap-2 rounded-xl bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary">
              <GraduationCap size={18} />
              Keep learning
            </div>
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              Explore your dashboard
              <ArrowUpRight size={15} />
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <NotificationBell />

          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-4 text-sm font-semibold transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut size={16} />
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </div>
    </section>
  );
}
