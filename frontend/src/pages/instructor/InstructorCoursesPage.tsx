import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  BookOpen,
  Plus,
  ArrowLeft,
  FileText,
  ClipboardList,
  Clock3,
  CheckCircle2,
  XCircle,
  AlertCircle,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import api from "@/services/api";

type InstructorCourse = {
  id: string;
  title: string;
  status: "pending" | "approved" | "rejected" | string;
};

function getStatusStyle(status: string) {
  switch (status) {
    case "approved":
      return {
        label: "Approved",
        icon: CheckCircle2,
        className: "bg-green-500/10 text-green-700 border-green-500/20",
      };
    case "rejected":
      return {
        label: "Rejected",
        icon: XCircle,
        className: "bg-destructive/10 text-destructive border-destructive/20",
      };
    case "pending":
      return {
        label: "Pending Review",
        icon: Clock3,
        className: "bg-amber-500/10 text-amber-700 border-amber-500/20",
      };
    default:
      return {
        label: status,
        icon: AlertCircle,
        className: "bg-muted text-muted-foreground border-border",
      };
  }
}

export default function InstructorCoursesPage() {
  const [courses, setCourses] = useState<InstructorCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCourses() {
      try {
        const response = await api.get("/courses/instructor/me");

        if (!cancelled && response.data?.success) {
          setCourses(response.data.data ?? []);
        }
      } catch (err) {
        console.error("Failed to load instructor courses:", err);

        if (!cancelled) {
          setError("Unable to load your courses. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCourses();

    return () => {
      cancelled = true;
    };
  }, []);

  const approvedCount = courses.filter(
    (course) => course.status === "approved",
  ).length;

  const pendingCount = courses.filter(
    (course) => course.status === "pending",
  ).length;

  const rejectedCount = courses.filter(
    (course) => course.status === "rejected",
  ).length;

  return (
    <main className="min-h-screen bg-[#f8f7fc] px-4 py-8 text-foreground sm:px-6 lg:py-12">
      <div className="mx-auto max-w-6xl">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <Link
              to="/dashboard"
              className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-primary"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <GraduationCap className="h-6 w-6" />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  My Courses
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Create and manage your teaching content.
                </p>
              </div>
            </div>
          </div>

          <Link
            to="/instructor/courses/new"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/15 transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Create New Course
          </Link>
        </div>

        {/* Course Statistics */}
        {!loading && !error && (
          <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Total Courses</p>
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <p className="mt-3 text-3xl font-bold">{courses.length}</p>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Approved</p>
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <p className="mt-3 text-3xl font-bold">{approvedCount}</p>
            </div>

            <div className="rounded-2xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">Pending Review</p>
                <Clock3 className="h-5 w-5 text-amber-600" />
              </div>
              <p className="mt-3 text-3xl font-bold">{pendingCount}</p>
            </div>
          </section>
        )}

        {/* Error State */}
        {error && (
          <div
            role="alert"
            className="mt-8 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">Something went wrong</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="mt-8 flex min-h-56 flex-col items-center justify-center rounded-2xl border bg-card">
            <RefreshCw className="h-7 w-7 animate-spin text-primary" />
            <p className="mt-4 text-sm text-muted-foreground">
              Loading your courses...
            </p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && courses.length === 0 && (
          <section className="mt-8 flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <BookOpen className="h-8 w-8" />
            </div>

            <h2 className="mt-5 text-xl font-bold">No courses yet</h2>

            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              You haven't created any courses. Start by creating your first
              course and share your knowledge with students.
            </p>

            <Link
              to="/instructor/courses/new"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Create Your First Course
            </Link>
          </section>
        )}

        {/* Course List */}
        {!loading && !error && courses.length > 0 && (
          <section className="mt-8">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Your Course Library</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Manage your courses and their learning content.
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              {courses.map((course) => {
                const status = getStatusStyle(course.status);
                const StatusIcon = status.icon;

                return (
                  <article
                    key={course.id}
                    className="rounded-2xl border bg-card p-5 shadow-sm transition hover:border-primary/30 hover:shadow-md sm:p-6"
                  >
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <BookOpen className="h-6 w-6" />
                        </div>

                        <div className="min-w-0">
                          <h3 className="break-words text-lg font-bold">
                            {course.title}
                          </h3>

                          <span
                            className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold capitalize ${status.className}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" />
                            {status.label}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {course.status === "approved" && (
                          <Link
                            to={`/instructor/courses/${course.id}/content`}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                          >
                            <FileText className="h-4 w-4" />
                            Manage Content
                          </Link>
                        )}

                        <Link
                          to={`/instructor/courses/${course.id}/assignments`}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition hover:border-primary hover:text-primary"
                        >
                          <ClipboardList className="h-4 w-4" />
                          Assignments
                        </Link>

                        <Link
                          to={`/instructor/courses/${course.id}/quizzes`}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition hover:border-primary hover:text-primary"
                        >
                          <BookOpen className="h-4 w-4" />
                          Quizzes
                        </Link>
                      </div>
                    </div>

                    {course.status === "pending" && (
                      <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                        <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                        <p className="text-sm leading-6 text-muted-foreground">
                          Your course is waiting for admin approval. Content
                          management will be available after approval.
                        </p>
                      </div>
                    )}

                    {course.status === "rejected" && (
                      <div className="mt-5 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                        <p className="text-sm leading-6 text-destructive">
                          Your course was rejected. Please contact the admin.
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="mt-5 text-right text-sm text-muted-foreground">
              {rejectedCount} rejected course{rejectedCount === 1 ? "" : "s"}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
