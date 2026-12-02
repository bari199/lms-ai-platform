import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import {
  ArrowUpRight,
  ChevronRight,
  BookOpen,
  BrainCircuit,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  X,
  Flag
} from "lucide-react";

import api from "@/services/api";
import { clearTokens, getAccessToken } from "@/services/tokenStorage";
import { clearAuth, setUser } from "@/store/authSlice";
import type { AppDispatch, RootState } from "@/store";

type NavigationItem = {
  label: string;
  description: string;
  href: string;
  icon: typeof LayoutDashboard;
  section: "main" | "workspace";
};

export default function DashboardLayout() {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isInstructor = user?.roles?.includes("instructor") ?? false;
  const isStudent = user?.roles?.includes("student") ?? false;
  const isAdmin = user?.roles?.includes("admin") ?? false;

  // Give Instructor navigation priority if an account has multiple roles.
  // My Learning and Explore Course are shown only to Student accounts.
  const navigation: NavigationItem[] = isInstructor
    ? [
        {
          label: "Instructor Overview",
          description: "Your teaching home",
          href: "/dashboard",
          icon: LayoutDashboard,
          section: "main",
        },
        {
          label: "Create a Course",
          description: "Share your knowledge",
          href: "/instructor/courses/new",
          icon: PlusCircle,
          section: "main",
        },
        {
          label: "Manage Courses",
          description: "Your published content",
          href: "/instructor/courses",
          icon: BookOpen,
          section: "main",
        },
      ]
    : isStudent
      ? [
          {
            label: "Overview for Students",
            description: "Your learning home",
            href: "/dashboard",
            icon: LayoutDashboard,
            section: "main",
          },
          {
            label: "My Learning",
            description: "Continue your courses",
            href: "/my-courses",
            icon: GraduationCap,
            section: "main",
          },
          {
            label: "Explore Course",
            description: "Find your next skill",
            href: "/courses",
            icon: Compass,
            section: "main",
          },
          {
            label: "AI Learning Insight",
            description: "Your learning companion",
            href: "#ai-insights",
            icon: BrainCircuit,
            section: "workspace",
          },
        ]
      : isAdmin
        ? [
            {
              label: "Admin Overview",
              description: "Platform administration",
              href: "/admin/overview",
              icon: LayoutDashboard,
              section: "main",
            },
            {
              label: "Review Courses",
              description: "Course approvals",
              href: "/admin/courses",
              icon: ShieldCheck,
              section: "main",
            },
            {
              label: "Manage Users",
              description: "User accounts and roles",
              href: "/admin/users",
              icon: ShieldCheck,
              section: "main",
            },
            {
              label: "Discussion Moderation",
              description: "Review flagged discussions",
              href: "/admin/moderation",
              icon: Flag,
              section: "main",
            },
          ]
        : [
            {
              label: "Overview",
              description: "Your dashboard",
              href: "/dashboard",
              icon: LayoutDashboard,
              section: "main",
            },
          ];

  useEffect(() => {
    let cancelled = false;
    async function loadProfile() {
      if (!getAccessToken()) return;
      try {
        const response = await api.get("/auth/me");
        if (!cancelled && response.data?.success && response.data?.data) {
          dispatch(setUser(response.data.data));
        }
      } catch (loadError) {
        console.error("Failed to restore user profile:", loadError);
      }
    }
    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setError("");
    try {
      await api.post("/auth/logout");
    } catch (logoutError) {
      console.error("Logout API request failed:", logoutError);
      setError(
        "The logout request failed. Your local session will still be cleared.",
      );
    } finally {
      clearTokens();
      dispatch(clearAuth());
      navigate("/login", { replace: true });
      setLoggingOut(false);
    }
  }

  const displayName = user?.full_name ?? "Learner";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  const isActiveItem = (item: NavigationItem) => {
    if (item.href.startsWith("#")) {
      return location.pathname === "/dashboard" && location.hash === item.href;
    }
    if (item.href === "/dashboard") {
      return location.pathname === "/dashboard" || location.pathname === "/";
    }
    return location.pathname === item.href;
  };

  const renderNavigation = (items: NavigationItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      const active = isActiveItem(item);
      const className = [
        "group flex w-full items-center rounded-xl text-left transition-colors duration-150",
        sidebarCollapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5",
        active
          ? "bg-violet-600 text-white"
          : "text-slate-500 hover:bg-violet-50 hover:text-violet-700 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-violet-300",
      ].join(" ");
      const children = (
        <>
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${active ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500 group-hover:bg-violet-100 group-hover:text-violet-700 dark:bg-white/5 dark:text-slate-400"}`}
          >
            <Icon size={18} strokeWidth={1.9} />
          </span>
          {!sidebarCollapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">
                  {item.label}
                </span>
                <span
                  className={`mt-0.5 block truncate text-[11px] ${active ? "text-violet-100" : "text-slate-400"}`}
                >
                  {item.description}
                </span>
              </span>
              {active ? (
                <span className="size-1.5 rounded-full bg-white" />
              ) : (
                <ChevronRight
                  size={14}
                  className="opacity-0 transition-opacity group-hover:opacity-50"
                />
              )}
            </>
          )}
        </>
      );
      if (item.href.startsWith("#")) {
        return (
          <a
            key={item.href}
            href={item.href}
            title={sidebarCollapsed ? item.label : undefined}
            aria-label={item.label}
            onClick={() => setMobileNavOpen(false)}
            className={className}
          >
            {children}
          </a>
        );
      }
      return (
        <NavLink
          key={item.href}
          to={item.href}
          title={sidebarCollapsed ? item.label : undefined}
          aria-label={item.label}
          onClick={() => setMobileNavOpen(false)}
          className={className}
        >
          {children}
        </NavLink>
      );
    });

  const mainItems = navigation.filter((item) => item.section === "main");
  const workspaceItems = navigation.filter(
    (item) => item.section === "workspace",
  );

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
          <div className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Workspace
          </div>
        )}
        <nav className="space-y-1" aria-label="Dashboard navigation">
          {renderNavigation(mainItems)}
        </nav>
        {workspaceItems.length > 0 && (
          <>
            {!sidebarCollapsed && (
              <div className="mb-3 mt-5 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Your tools
              </div>
            )}
            <nav className="mt-2 space-y-1" aria-label="Workspace tools">
              {renderNavigation(workspaceItems)}
            </nav>
          </>
        )}

        {isStudent && !sidebarCollapsed && (
          <div className="mt-5 overflow-hidden rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-indigo-50 p-3 dark:border-violet-400/15 dark:from-violet-500/10 dark:via-slate-900 dark:to-indigo-500/10">
            <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-violet-600 text-white">
              <Sparkles size={15} />
            </div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Learn smarter with AI
            </p>
            <p className="mt-1 text-[11px] leading-4 text-slate-500 dark:text-slate-400">
              Get help understanding lessons and discovering what to learn next.
            </p>
            <a
              href="#ai-insights"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 hover:text-violet-900 dark:text-violet-300"
            >
              Explore AI insights <ArrowUpRight size={12} />
            </a>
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
                title="Log out"
                aria-label="Log out"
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
              title="Log out"
              aria-label="Log out"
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
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMobileNavOpen(false)}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
          />
          <aside className="relative h-full w-[min(86vw,280px)] border-r border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#11111a]">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-h-[calc(100vh-4rem)] min-w-0 flex-1">
        <main
          id="dashboard"
          className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-5 sm:py-6 lg:px-7"
        >
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
            >
              {error}
            </p>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
