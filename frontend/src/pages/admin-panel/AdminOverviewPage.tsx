import { useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Clock,
  DollarSign,
  GraduationCap,
  Users,
} from "lucide-react";
import api from "@/services/api";

type Analytics = {
  total_users: number;
  active_users: number;
  daily_active_users: number;
  total_courses: number;
  pending_courses: number;
  total_enrollments: number;
  completed_enrollments: number;
  completion_rate: number;
  total_revenue: number;
};

const initialAnalytics: Analytics = {
  total_users: 0,
  active_users: 0,
  daily_active_users: 0,
  total_courses: 0,
  pending_courses: 0,
  total_enrollments: 0,
  completed_enrollments: 0,
  completion_rate: 0,
  total_revenue: 0,
};

export default function AdminOverviewPage() {
  const [analytics, setAnalytics] = useState<Analytics>(initialAnalytics);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadAnalytics() {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/admin/analytics/overview");

        if (!cancelled && response.data?.success) {
          setAnalytics({
            ...initialAnalytics,
            ...response.data.data,
          });
        }
      } catch (err) {
        console.error("Admin analytics error:", err);

        if (!cancelled) {
          setError("Unable to load analytics. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, []);

  const cards = [
    {
      title: "Total Users",
      value: analytics.total_users,
      icon: Users,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-500/10",
    },
    {
      title: "Active Users",
      value: analytics.active_users,
      icon: Activity,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-500/10",
    },
    {
      title: "Daily Active",
      value: analytics.daily_active_users,
      icon: Users,
      color: "text-violet-600",
      bg: "bg-violet-50 dark:bg-violet-500/10",
    },
    {
      title: "Total Courses",
      value: analytics.total_courses,
      icon: BookOpen,
      color: "text-orange-600",
      bg: "bg-orange-50 dark:bg-orange-500/10",
    },
    {
      title: "Pending Courses",
      value: analytics.pending_courses,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50 dark:bg-amber-500/10",
    },
    {
      title: "Total Enrollments",
      value: analytics.total_enrollments,
      icon: GraduationCap,
      color: "text-indigo-600",
      bg: "bg-indigo-50 dark:bg-indigo-500/10",
    },
    {
      title: "Completed Enrollments",
      value: analytics.completed_enrollments,
      icon: CheckCircle2,
      color: "text-teal-600",
      bg: "bg-teal-50 dark:bg-teal-500/10",
    },
    {
      title: "Total Revenue",
      value: `₹${Number(analytics.total_revenue).toLocaleString("en-IN")}`,
      icon: DollarSign,
      color: "text-green-600",
      bg: "bg-green-50 dark:bg-green-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-violet-600 dark:text-violet-300">
          Platform Administration
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          Admin Overview
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Monitor users, courses, enrollments and platform revenue.
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-white/10"
            />
          ))}
        </div>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <article
                  key={card.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#151520]"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      {card.title}
                    </p>
                    <span className={`rounded-xl p-2 ${card.bg}`}>
                      <Icon size={19} className={card.color} />
                    </span>
                  </div>

                  <p className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {typeof card.value === "number"
                      ? card.value.toLocaleString("en-IN")
                      : card.value}
                  </p>
                </article>
              );
            })}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151520]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">
                  Enrollment Completion
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Percentage of enrollments completed
                </p>
              </div>
              <span className="text-2xl font-extrabold text-violet-600 dark:text-violet-300">
                {Number(analytics.completion_rate).toFixed(2)}%
              </span>
            </div>

            <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-violet-600 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(0, Number(analytics.completion_rate)),
                  )}%`,
                }}
              />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
