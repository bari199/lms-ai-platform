import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowUpRight,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import CourseRecommendations from "@/pages/dashboard/CourseRecommendations";
import StudentAiInsights from "@/components/ai/StudentAiInsights";
import InstructorCoursesPanel from "@/components/dashboard/InstructorCoursesPanel";
import NotificationBell from "@/components/common/NotificationBell";

import api from "@/services/api";
import { getAccessToken } from "@/services/tokenStorage";
import { setUser } from "@/store/authSlice";
import type { AppDispatch, RootState } from "@/store";

type InstructorCourse = {
  id: string;
  title: string;
  status: "pending" | "approved" | "rejected" | string;
  created_at?: string;
};

export default function DashboardPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const dispatch = useDispatch<AppDispatch>();

  const [instructorCourses, setInstructorCourses] = useState<
    InstructorCourse[]
  >([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState("");

  const isInstructor = user?.roles?.includes("instructor") ?? false;
  const isAdmin = user?.roles?.includes("admin") ?? false;
  const isStudent = user?.roles?.includes("student") ?? false;

  const displayName = user?.full_name ?? "Learner";

  // Restore authenticated user profile
  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      if (!getAccessToken()) return;

      try {
        const response = await api.get("/auth/me");

        if (!cancelled && response.data?.success && response.data?.data) {
          dispatch(setUser(response.data.data));
        }
      } catch (error) {
        console.error("Failed to restore user profile:", error);
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  // Load instructor courses
  useEffect(() => {
    if (!isInstructor || !getAccessToken()) {
      setInstructorCourses([]);
      setCoursesLoading(false);
      setCoursesError("");
      return;
    }

    let cancelled = false;

    async function loadInstructorCourses() {
      setCoursesLoading(true);
      setCoursesError("");

      try {
        const response = await api.get("/courses/instructor/me");

        if (!cancelled && response.data?.success) {
          setInstructorCourses(response.data.data ?? []);
        }
      } catch (error) {
        console.error("Failed to load instructor courses:", error);

        if (!cancelled) {
          setCoursesError(
            "Failed to load your courses. Please refresh the page.",
          );
        }
      } finally {
        if (!cancelled) {
          setCoursesLoading(false);
        }
      }
    }

    void loadInstructorCourses();

    return () => {
      cancelled = true;
    };
  }, [isInstructor]);

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#171329] px-5 py-5 text-white shadow-[0_12px_34px_rgba(39,24,83,0.12)] sm:px-7 sm:py-6">
        <div className="pointer-events-none absolute -right-10 -top-32 -z-10 size-56 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-36 right-1/3 -z-10 size-48 rounded-full bg-indigo-500/15 blur-3xl" />

        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-violet-100">
              <Sparkles size={13} /> YOUR PERSONAL LEARNING SPACE
            </div>

            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Welcome back, {displayName.split(" ")[0]}!
            </h1>

            <p className="mt-2 max-w-xl text-xs leading-5 text-violet-100/75 sm:text-sm">
              Every lesson moves you forward. Pick up where you left off or
              explore a new skill today.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/my-courses"
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 font-bold text-violet-800 hover:bg-violet-50"
              >
                Continue learning <ArrowUpRight size={15} />
              </Link>

              <Link
                to="/courses"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-4 text-sm font-medium text-white hover:bg-white/10"
              >
                Explore courses
              </Link>
            </div>
          </div>

          <div className="hidden min-w-[160px] rounded-xl border border-white/10 bg-white/[0.07] p-3 backdrop-blur-md md:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-200/70">
              Your status
            </p>

            <div className="mt-3 flex items-center gap-2">
              <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]" />
              <span className="text-sm font-semibold">Ready to learn</span>
            </div>

            <p className="mt-2 text-xs text-violet-100/60">
              {user?.roles?.join(" · ") ?? "Learner"}
            </p>
          </div>
        </div>
      </section>

      {isStudent && (
        <>
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-600 dark:text-violet-300">
                  Pick up your progress
                </p>

                <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
                  Your learning continues here
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Jump back into your enrolled courses or discover something
                  new.
                </p>
              </div>

              <Link
                to="/my-courses"
                className="inline-flex items-center gap-1 text-sm font-bold text-violet-700 hover:text-violet-900 dark:text-violet-300"
              >
                All my courses <ChevronRight size={16} />
              </Link>
            </div>

            <CourseRecommendations />
          </section>

          <section id="ai-insights" className="scroll-mt-28 space-y-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-600 dark:text-violet-300">
                  Powered by your learning activity
                </p>

                <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
                  AI learning insights
                </h2>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Personalized guidance to help you learn with more confidence.
                </p>
              </div>

              <span className="hidden items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-[11px] font-semibold text-violet-700 sm:inline-flex dark:border-violet-400/20 dark:bg-violet-400/10 dark:text-violet-300">
                <Sparkles size={12} /> AI powered
              </span>
            </div>

            <StudentAiInsights />
          </section>
        </>
      )}

      {isInstructor && (
        <section className="space-y-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-600 dark:text-violet-300">
              Teaching workspace
            </p>

            <h2 className="mt-1 text-xl font-extrabold tracking-tight">
              Your courses
            </h2>
          </div>

          <InstructorCoursesPanel
            courses={instructorCourses}
            loading={coursesLoading}
            error={coursesError}
          />
        </section>
      )}

      {!isStudent && !isInstructor && isAdmin && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-violet-600" />

            <div>
              <h2 className="font-bold">Administrator workspace</h2>

              <p className="text-sm text-slate-500 dark:text-slate-400">
                Review and manage platform courses.
              </p>
            </div>
          </div>

          <Link
            to="/admin/courses"
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
          >
            Review courses
          </Link>
        </section>
      )}
    </div>
  );
}
