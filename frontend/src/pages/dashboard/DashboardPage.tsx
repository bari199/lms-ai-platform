import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router";

import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardQuickActions from "@/components/dashboard/DashboardQuickActions";
import DashboardAccountCard from "@/components/dashboard/DashboardAccountCard";
import InstructorCoursesPanel from "@/components/dashboard/InstructorCoursesPanel";

import CourseRecommendations from "@/pages/dashboard/CourseRecommendations";
import StudentAiInsights from "@/components/ai/StudentAiInsights";

import api from "@/services/api";
import { clearTokens, getAccessToken } from "@/services/tokenStorage";
import { clearAuth, setUser } from "@/store/authSlice";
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
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  const [instructorCourses, setInstructorCourses] = useState<
    InstructorCourse[]
  >([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState("");

  const isInstructor = user?.roles?.includes("instructor") ?? false;
  const isAdmin = user?.roles?.includes("admin") ?? false;
  const isStudent = user?.roles?.includes("student") ?? false;

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      if (!getAccessToken()) {
        return;
      }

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

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);
    setError("");

    try {
      await api.post("/auth/logout");
    } catch (error) {
      console.error("Logout API request failed:", error);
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

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <DashboardHeader
          userName={user?.full_name ?? "User"}
          loggingOut={loggingOut}
          onLogout={handleLogout}
        />

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <DashboardAccountCard
          fullName={user?.full_name ?? "Not available"}
          email={user?.email ?? "Not available"}
          roles={user?.roles ?? []}
        />

        <DashboardQuickActions
          isStudent={isStudent}
          isInstructor={isInstructor}
          isAdmin={isAdmin}
        />

        {isStudent && (
          <>
            <CourseRecommendations />
            <StudentAiInsights />
          </>
        )}

        {isInstructor && (
          <InstructorCoursesPanel
            courses={instructorCourses}
            loading={coursesLoading}
            error={coursesError}
          />
        )}
      </div>
    </main>
  );
}
