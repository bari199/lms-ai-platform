import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Sparkles,
  Flame,
  X,
} from "lucide-react";

import api from "@/services/api";
import MyCourseCard from "@/components/my-courses/MyCourseCard";
import { Button } from "@/components/ui/button";
import { clearTokens } from "@/services/tokenStorage";
import { clearAuth } from "@/store/authSlice";
import type { AppDispatch, RootState } from "@/store";

interface Enrollment {
  enrollment_id: string;
  course_id: string;
  enrolled_at: string;
  progress_percentage: number | string;
  completed_at: string | null;
  title: string;
  description: string | null;
  category: string | null;
  difficulty: string | null;
  thumbnail_url: string | null;
  price: number | string;
}

interface Certificate {
  id: string;
  course_id: string;
  certificate_url: string;
  issued_at: string;
}

interface GamificationStreak {
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
}

interface EarnedBadge {
  id: number;
  name: string;
  description: string | null;
  earned_at: string;
}

type CourseFilter = "all" | "in-progress" | "completed";

export default function MyCoursesPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();

  const [courses, setCourses] = useState<Enrollment[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [streak, setStreak] = useState<GamificationStreak>({
    current_streak: 0,
    longest_streak: 0,
    last_active_date: null,
  });

  const [earnedBadges, setEarnedBadges] = useState<EarnedBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [filter, setFilter] = useState<CourseFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [coursesResult, gamificationResult] = await Promise.allSettled([
          api.get("/courses/enrollments/me"),
          api.get("/gamification"),
        ]);

        if (coursesResult.status === "rejected") {
          throw coursesResult.reason;
        }

        const enrollments = coursesResult.value.data?.enrollments;
        if (!Array.isArray(enrollments)) {
          throw new Error("Unexpected enrollment response.");
        }

        if (active) setCourses(enrollments);

        if (gamificationResult.status === "fulfilled") {
          const gamificationData = gamificationResult.value.data;

          if (active && Array.isArray(gamificationData?.certificates)) {
            setCertificates(gamificationData.certificates);
          }

          if (active && gamificationData?.streak) {
            setStreak({
              current_streak:
                Number(gamificationData.streak.current_streak) || 0,
              longest_streak:
                Number(gamificationData.streak.longest_streak) || 0,
              last_active_date:
                gamificationData.streak.last_active_date ?? null,
            });
          }

          if (active && Array.isArray(gamificationData?.badges)) {
            setEarnedBadges(gamificationData.badges);
          }
        } else {
          console.error(
            "Failed to load gamification summary:",
            gamificationResult.reason,
          );
        }
      } catch (loadError) {
        console.error("Failed to load My Courses:", loadError);
        if (active) setError("Could not load your courses. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, []);

  async function handleDownloadCertificate(certificateId: string) {
    if (downloadingId) return;

    setDownloadingId(certificateId);
    setDownloadError("");
    let downloadUrl: string | null = null;

    try {
      const response = await api.get(
        `/gamification/certificates/${certificateId}/download`,
        { responseType: "blob" },
      );

      const blob = new Blob([response.data], { type: "application/pdf" });
      downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `certificate-${certificateId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (downloadErr) {
      console.error("Certificate download failed:", downloadErr);
      setDownloadError("Certificate download failed. Please try again.");
    } finally {
      if (downloadUrl) {
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl!), 1000);
      }
      setDownloadingId("");
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await api.post("/auth/logout");
    } catch (logoutErr) {
      console.error("Logout API request failed:", logoutErr);
    } finally {
      clearTokens();
      dispatch(clearAuth());
      navigate("/login", { replace: true });
      setLoggingOut(false);
    }
  }

  const completedCourses = courses.filter((course) =>
    certificates.some(
      (certificate) => certificate.course_id === course.course_id,
    ),
  ).length;
  const inProgressCourses = courses.filter((course) => {
    const progress = Number(course.progress_percentage) || 0;
    return progress > 0 && progress < 100 && !course.completed_at;
  }).length;
  const completionRate = courses.length
    ? Math.round((completedCourses / courses.length) * 100)
    : 0;

  const filteredCourses = courses.filter((course) => {
    const progress = Number(course.progress_percentage) || 0;
    const isCompleted =
      Boolean(course.completed_at) ||
      progress >= 100 ||
      certificates.some(
        (certificate) => certificate.course_id === course.course_id,
      );

    const matchesFilter =
      filter === "all" ||
      (filter === "completed" && isCompleted) ||
      (filter === "in-progress" && !isCompleted);

    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      course.title.toLowerCase().includes(query) ||
      (course.category ?? "").toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const displayName = user?.full_name ?? "Learner";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const navigation = [
    {
      label: "Overview",
      description: "Your learning home",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "My learning",
      description: "Your enrolled courses",
      href: "/my-courses",
      icon: GraduationCap,
    },
    {
      label: "Explore courses",
      description: "Find your next skill",
      href: "/courses",
      icon: Compass,
    },
    {
      label: "AI learning insights",
      description: "Your learning companion",
      href: "/dashboard#ai-insights",
      icon: BrainCircuit,
    },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard#ai-insights") return false;
    if (href === "/dashboard") {
      return location.pathname === "/dashboard" || location.pathname === "/";
    }
    return location.pathname === href;
  };

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={[
          "flex h-12 shrink-0 items-center border-b border-slate-200/70 dark:border-white/10",
          sidebarCollapsed ? "justify-center px-2" : "justify-end px-3",
        ].join(" ")}
      >
        <button
          type="button"
          onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-violet-50 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-400 dark:hover:bg-white/10"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={sidebarCollapsed}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen size={17} />
          ) : (
            <PanelLeftClose size={17} />
          )}
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="ml-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X size={17} />
        </button>
      </div>

      <div
        className={[
          "min-h-0 flex-1 overflow-y-auto py-3",
          sidebarCollapsed ? "px-2" : "px-3",
        ].join(" ")}
      >
        {!sidebarCollapsed && (
          <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Workspace
          </p>
        )}
        <nav className="space-y-1" aria-label="Student navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={() => setMobileNavOpen(false)}
                title={sidebarCollapsed ? item.label : undefined}
                aria-label={item.label}
                className={[
                  "group flex min-h-10 items-center rounded-xl transition-colors duration-150",
                  sidebarCollapsed ? "justify-center px-2" : "gap-3 px-3 py-2",
                  active
                    ? "bg-violet-600 text-white"
                    : "text-slate-500 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-violet-300",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex size-8 shrink-0 items-center justify-center rounded-lg",
                    active
                      ? "bg-white/15 text-white"
                      : "bg-slate-100 text-slate-500 group-hover:bg-violet-100 group-hover:text-violet-700 dark:bg-white/5 dark:text-slate-400",
                  ].join(" ")}
                >
                  <Icon size={17} strokeWidth={1.9} />
                </span>
                {!sidebarCollapsed && (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold">
                        {item.label}
                      </span>
                      <span
                        className={`mt-0.5 block truncate text-[10px] ${active ? "text-violet-100" : "text-slate-400"}`}
                      >
                        {item.description}
                      </span>
                    </span>
                    {active && (
                      <span className="size-1.5 rounded-full bg-white" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="mt-5 rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-indigo-50 p-3 dark:border-violet-400/15 dark:from-violet-500/10 dark:via-slate-900 dark:to-indigo-500/10">
            <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-violet-600 text-white">
              <Sparkles size={15} />
            </div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Keep your momentum
            </p>
            <p className="mt-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400">
              A little progress every day builds lasting skills.
            </p>
            <Link
              to="/courses"
              onClick={() => setMobileNavOpen(false)}
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 dark:text-violet-300"
            >
              Find another course <ArrowUpRight size={12} />
            </Link>
          </div>
        )}
      </div>

      <div
        className={[
          "shrink-0 border-t border-slate-200/80 dark:border-white/10",
          sidebarCollapsed ? "p-2" : "p-3",
        ].join(" ")}
      >
        <div
          className={[
            "flex items-center rounded-xl bg-slate-50 dark:bg-white/5",
            sidebarCollapsed ? "justify-center p-2" : "gap-2.5 p-2",
          ].join(" ")}
        >
          <div
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-xs font-bold text-white"
            title={displayName}
          >
            {initials || "L"}
          </div>
          {!sidebarCollapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {displayName}
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {user?.email ?? "Signed in learner"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                aria-label="Log out"
                title="Log out"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-500/10"
              >
                <LogOut size={15} />
              </button>
            </>
          )}
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              aria-label="Log out"
              title="Log out"
              className="flex size-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-500/10"
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-start bg-[#f7f7fb] text-slate-900 dark:bg-[#0b0b12] dark:text-slate-100">
      <aside
        className={`sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 self-start border-r border-slate-200/80 bg-white transition-[width] duration-150 ease-out lg:block dark:border-white/10 dark:bg-[#11111a] ${sidebarCollapsed ? "w-[72px]" : "w-[240px]"}`}
      >
        {sidebar}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMobileNavOpen(false)}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
          />
          <aside className="relative h-full w-[min(86vw,300px)] border-r border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#11111a]">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-[1180px] space-y-5 px-3 py-4 sm:px-5 sm:py-5 xl:px-6">
          <section className="relative isolate overflow-hidden rounded-2xl bg-[#171329] px-4 py-4 text-white shadow-[0_10px_30px_rgba(39,24,83,0.12)] sm:px-6 sm:py-5">
            <div className="pointer-events-none absolute -right-12 -top-28 -z-10 size-[220px] rounded-full bg-violet-500/25 blur-[75px]" />
            <div className="pointer-events-none absolute -bottom-36 right-1/3 -z-10 size-[190px] rounded-full bg-indigo-500/15 blur-[75px]" />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[9px] font-bold tracking-[0.13em] text-violet-100">
                  <GraduationCap size={13} /> YOUR LEARNING LIBRARY
                </span>
                <h2 className="mt-2.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                  Keep growing, {displayName.split(" ")[0]}.
                </h2>
                <p className="mt-2 max-w-lg text-xs leading-5 text-violet-100/75 sm:text-sm">
                  Your courses, progress and achievements are together here.
                  Pick a lesson and keep moving forward.
                </p>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => navigate("/courses")}
                    className="h-8 rounded-lg bg-white px-3 text-xs font-bold text-violet-800 hover:bg-violet-50"
                  >
                    Discover courses <ArrowUpRight size={15} />
                  </Button>
                </div>
              </div>
              <div className="grid min-w-[190px] grid-cols-2 gap-2">
                <div className="rounded-xl border border-white/10 bg-white/[0.07] p-3 backdrop-blur-md">
                  <BookOpen size={17} className="text-violet-200" />
                  <p className="mt-2 text-xl font-extrabold">
                    {courses.length}
                  </p>
                  <p className="mt-1 text-[11px] text-violet-100/65">
                    Enrolled courses
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.07] p-3 backdrop-blur-md">
                  <Award size={17} className="text-amber-200" />
                  <p className="mt-2 text-xl font-extrabold">
                    {completedCourses}
                  </p>
                  <p className="mt-1 text-[11px] text-violet-100/65">
                    Certificates
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <article className="rounded-xl border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-4 dark:border-orange-500/20 dark:from-orange-500/10 dark:to-background">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-orange-700 dark:text-orange-300">
                    Current Learning Streak
                  </p>
                  <p className="mt-2 text-3xl font-extrabold">
                    {loading ? "—" : streak.current_streak}
                    <span className="ml-1 text-sm font-medium text-muted-foreground">
                      days
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Longest streak: {streak.longest_streak} days
                  </p>
                </div>
                <Flame size={30} className="shrink-0 text-orange-500" />
              </div>
            </article>

            <article className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    Earned Achievements
                  </p>
                  <p className="mt-2 text-3xl font-extrabold">
                    {loading ? "—" : earnedBadges.length}
                  </p>
                </div>
                <Award size={28} className="shrink-0 text-amber-500" />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {earnedBadges.length > 0 ? (
                  earnedBadges.map((badge) => (
                    <span
                      key={badge.id}
                      title={badge.description ?? badge.name}
                      className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300"
                    >
                      🏆 {badge.name}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Complete courses, maintain your streak, and achieve perfect
                    quiz scores to earn badges.
                  </p>
                )}
              </div>
            </article>
          </section>

          {downloadError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
            >
              {downloadError}
            </p>
          )}

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-500/20 dark:bg-red-500/10">
              <p
                role="alert"
                className="text-sm text-red-700 dark:text-red-300"
              >
                {error}
              </p>
              <Button
                variant="outline"
                className="mt-4 rounded-xl"
                onClick={() => window.location.reload()}
              >
                <RefreshCw size={15} /> Reload page
              </Button>
            </div>
          )}

          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.025)] dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Total enrolled
                </span>
                <span className="flex size-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                  <BookOpen size={17} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">
                {loading ? "—" : courses.length}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Courses in your library
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.025)] dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  In progress
                </span>
                <span className="flex size-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
                  <RefreshCw size={17} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">
                {loading ? "—" : inProgressCourses}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Keep the momentum going
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.025)] dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Completed
                </span>
                <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
                  <CheckCircle2 size={17} />
                </span>
              </div>
              <p className="mt-2 text-2xl font-extrabold tracking-tight">
                {loading ? "—" : completedCourses}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {completionRate}% of your enrolled courses
              </p>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-600 dark:text-violet-300">
                  Your personal library
                </p>
                <h2 className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">
                  My courses
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Pick up a course or revisit something you have completed.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="flex h-9 min-w-[190px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-slate-400 focus-within:border-violet-400 dark:border-white/10 dark:bg-white/[0.03]">
                  <Search size={16} />
                  <input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search your courses"
                    className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100"
                  />
                </label>
                <div className="flex rounded-lg border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/[0.03]">
                  {(
                    [
                      ["all", "All"],
                      ["in-progress", "In progress"],
                      ["completed", "Completed"],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setFilter(value)}
                      className={[
                        "rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition",
                        filter === value
                          ? "bg-violet-600 text-white shadow-sm"
                          : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5",
                      ].join(" ")}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loading && (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <RefreshCw
                  size={25}
                  className="mx-auto animate-spin text-violet-600"
                />
                <p
                  role="status"
                  className="mt-4 text-sm text-slate-500 dark:text-slate-400"
                >
                  Loading your learning library...
                </p>
              </div>
            )}

            {!loading && !error && courses.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center dark:border-white/15 dark:bg-white/[0.02]">
                <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                  <BookOpen size={26} />
                </span>
                <h3 className="mt-3 text-lg font-extrabold">
                  Your next chapter starts here
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
                  You have not enrolled in a course yet. Explore the catalogue
                  and find a subject you are excited to learn.
                </p>
                <Link
                  to="/courses"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white hover:bg-violet-700"
                >
                  Explore courses <ArrowUpRight size={15} />
                </Link>
              </div>
            )}

            {!loading &&
              !error &&
              courses.length > 0 &&
              filteredCourses.length === 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-white/10 dark:bg-white/[0.03]">
                  <Search size={24} className="mx-auto text-slate-400" />
                  <p className="mt-3 font-semibold">No matching courses</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Try another search or choose a different filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setFilter("all");
                    }}
                    className="mt-4 text-sm font-semibold text-violet-600 hover:underline dark:text-violet-300"
                  >
                    Clear filters
                  </button>
                </div>
              )}

            {!loading && !error && filteredCourses.length > 0 && (
              <div className="grid grid-cols-1 items-start justify-items-center gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredCourses.map((course) => {
                  const certificate = certificates.find(
                    (item) => item.course_id === course.course_id,
                  );
                  return (
                    <div
                      key={course.enrollment_id}
                      className="w-full max-w-[310px]"
                    >
                      <MyCourseCard
                        course={course}
                        certificate={certificate}
                        downloading={downloadingId === certificate?.id}
                        onDownloadCertificate={handleDownloadCertificate}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
            <p className="text-xs text-slate-400">
              Keep learning, keep moving forward.
            </p>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1 text-sm font-semibold text-violet-700 hover:text-violet-900 dark:text-violet-300"
            >
              Explore more courses <ChevronRight size={16} />
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
