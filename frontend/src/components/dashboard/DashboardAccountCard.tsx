import { Mail, ShieldCheck, UserRound } from "lucide-react";

interface DashboardAccountCardProps {
  fullName: string;
  email: string;
  roles: string[];
}

export default function DashboardAccountCard({
  fullName,
  email,
  roles,
}: DashboardAccountCardProps) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2">
        <UserRound size={19} className="text-primary" />
        <h2 className="text-lg font-bold">Account overview</h2>
      </div>

      <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <UserRound size={30} />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-xl font-bold">{fullName}</h3>

          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <Mail size={15} />
            <span className="truncate">{email}</span>
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {roles.map((role) => (
              <span
                key={role}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold capitalize text-primary"
              >
                <ShieldCheck size={13} />
                {role}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
