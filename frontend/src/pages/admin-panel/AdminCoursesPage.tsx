import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import axios from "axios";
import api from "@/services/api";
import type { RootState } from "@/store";

interface PendingCourse {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  difficulty: string | null;
  price: number | string;
  instructor_id: string;
  created_at?: string;
}

export default function AdminCoursesPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isAdmin = user?.roles?.includes("admin") ?? false;

  const [courses, setCourses] = useState<PendingCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadPendingCourses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/courses/pending");
      const data = response.data?.data;

      if (!Array.isArray(data)) {
        throw new Error("Unexpected pending courses response.");
      }

      setCourses(data);
    } catch (err) {
      console.error("Failed to load pending courses:", err);
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Could not load pending courses."
          : "Could not load pending courses.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void loadPendingCourses();
    } else {
      setLoading(false);
    }
  }, [isAdmin, loadPendingCourses]);

  async function reviewCourse(
    courseId: string,
    decision: "approved" | "rejected",
  ) {
    if (!isAdmin || reviewingId) return;

    setReviewingId(courseId);
    setError("");
    setMessage("");

    try {
      const response = await api.post(`/courses/${courseId}/approve`, {
        decision,
      });

      if (!response.data?.course) {
        throw new Error("Unexpected course review response.");
      }

      setCourses((current) =>
        current.filter((course) => course.id !== courseId),
      );

      setMessage(
        decision === "approved"
          ? "Course approved successfully."
          : "Course rejected successfully.",
      );
    } catch (err) {
      console.error("Course review failed:", err);
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Course review failed."
          : "Course review failed.",
      );
    } finally {
      setReviewingId("");
    }
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto w-full max-w-screen-2xl px-3 py-5 sm:px-5 sm:py-7 lg:px-8">
        <h1 className="text-2xl font-bold">Admin access required</h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Sign in with an admin account to review courses.
        </p>
        <Link to="/dashboard" className="mt-4 inline-block underline">
          Back to Dashboard
        </Link>
      </main>
    );
  }

  return (
    <main className="w-full min-w-0 bg-background px-0 py-2 text-foreground sm:py-4">
      <div className="mx-auto w-full max-w-screen-2xl min-w-0 space-y-4 sm:space-y-6">
        <Link
          to="/dashboard"
          className="mb-2 inline-block text-xs sm:text-sm text-muted-foreground hover:underline"
        >
          Back to Dashboard
        </Link>

        <h1 className="text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
          Course Approval
        </h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Review courses submitted by instructors.
        </p>

        {message && (
          <p role="status" className="mt-5 text-sm text-green-600">
            {message}
          </p>
        )}

        {error && (
          <div className="mt-5" role="alert">
            <p className="text-sm text-destructive">{error}</p>
            <button
              type="button"
              onClick={() => void loadPendingCourses()}
              className="mt-2 text-sm underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading && (
          <p role="status" className="mt-6">
            Loading pending courses...
          </p>
        )}

        {!loading && !error && courses.length === 0 && (
          <p className="mt-6 rounded-xl border p-6 text-muted-foreground">
            There are no pending courses to review.
          </p>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-6 sm:gap-4 xl:grid-cols-2">
          {courses.map((course) => (
            <article
              key={course.id}
              className="min-w-0 rounded-xl border bg-card p-4 shadow-sm sm:p-5 lg:p-6"
            >
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2.5">
                  <h2 className="break-words text-base font-semibold sm:text-lg">
                    {course.title}
                  </h2>

                  <p className="text-xs leading-5 text-muted-foreground sm:text-sm sm:leading-6">
                    {course.description || "No description provided."}
                  </p>

                  <p className="text-xs sm:text-sm">
                    Category: {course.category || "Not specified"}
                  </p>

                  <p className="text-xs sm:text-sm">
                    Difficulty: {course.difficulty || "Not specified"}
                  </p>

                  <p className="text-xs sm:text-sm">
                    Price:{" "}
                    {Number(course.price) === 0
                      ? "Free"
                      : `₹${Number(course.price).toLocaleString("en-IN")}`}
                  </p>

                  <p className="break-all text-[11px] text-muted-foreground sm:text-xs">
                    Instructor ID: {course.instructor_id}
                  </p>
                </div>

                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                  <button
                    type="button"
                    disabled={Boolean(reviewingId)}
                    onClick={() => void reviewCourse(course.id, "approved")}
                    className="min-h-10 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-50 sm:px-4 sm:text-sm"
                  >
                    {reviewingId === course.id ? "Saving..." : "Approve"}
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(reviewingId)}
                    onClick={() => void reviewCourse(course.id, "rejected")}
                    className="min-h-10 rounded-lg border px-3 py-2 text-xs font-medium disabled:opacity-50 sm:px-4 sm:text-sm"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
