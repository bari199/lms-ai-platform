import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import api from "@/services/api";

import type { Course } from "@/components/course-catalog/CourseCard";
import CourseCatalogHeader from "@/components/course-catalog/CourseCatalogHeader";
import CourseFilters from "@/components/course-catalog/CourseFilters";
import CourseGrid from "@/components/course-catalog/CourseGrid";
import CoursePagination from "@/components/course-catalog/CoursePagination";

interface CourseCatalogResponse {
  courses: Course[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function CourseCatalogPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const user = useSelector((state: RootState) => state.auth.user);
  const [enrollingId, setEnrollingId] = useState("");
  const [enrollMessage, setEnrollMessage] = useState("");
  const [enrollSuccess, setEnrollSuccess] = useState(false);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);

  // Read the signed-in student's enrollments so purchased courses show
  // "View Course" instead of another payment/enrollment action.
  useEffect(() => {
    let active = true;

    async function fetchMyEnrollments() {
      if (!user?.roles?.includes("student")) {
        setEnrolledCourseIds([]);
        return;
      }

      try {
        const response = await api.get("/courses/enrollments/me");
        const enrollments = response.data?.enrollments;

        if (!Array.isArray(enrollments)) {
          throw new Error("Unexpected enrollment response.");
        }

        if (active) {
          setEnrolledCourseIds(
            enrollments
              .map((enrollment: { course_id?: string }) => enrollment.course_id)
              .filter(
                (courseId: unknown): courseId is string =>
                  typeof courseId === "string",
              ),
          );
        }
      } catch (error) {
        console.error("Failed to load enrolled course IDs:", error);
        if (active) setEnrolledCourseIds([]);
      }
    }

    void fetchMyEnrollments();

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    let active = true;

    async function fetchCourses() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/courses", {
          params: {
            q: search.trim() || undefined,
            category: category.trim() || undefined,
            difficulty: difficulty || undefined,
            page,
          },
        });

        const result: CourseCatalogResponse | undefined = response.data?.data;

        if (!Array.isArray(result?.courses) || !result.pagination) {
          throw new Error("Unexpected courses API response.");
        }

        if (active) {
          setCourses(result.courses);
          setPagination(result.pagination);
        }
      } catch (err) {
        console.error("Failed to fetch courses:", err);

        if (active) {
          setError("Courses could not be loaded. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchCourses();

    return () => {
      active = false;
    };
  }, [search, category, difficulty, page, retryCount]);

  async function handleEnroll(courseId: string) {
    if (!user) {
      window.location.href = "/login";
      return;
    }

    if (!user.roles?.includes("student")) {
      setEnrollSuccess(false);
      setEnrollMessage("Only student accounts can enroll in courses.");
      return;
    }

    if (enrolledCourseIds.includes(courseId)) {
      return;
    }

    const course = courses.find((item) => item.id === courseId);

    if (!course) return;

    setEnrollingId(courseId);
    setEnrollMessage("");
    setEnrollSuccess(false);

    try {
      if (Number(course.price) > 0) {
        const response = await api.post("/payments/checkout-session", {
          courseId,
        });

        const checkoutUrl = response.data?.data?.checkoutUrl;

        if (!checkoutUrl) {
          throw new Error("Stripe Checkout URL was not returned.");
        }

        window.location.assign(checkoutUrl);
        return;
      }

      // Free courses can be enrolled directly.
      const response = await api.post(`/courses/${courseId}/enroll`);

      setEnrolledCourseIds((previous) =>
        previous.includes(courseId) ? previous : [...previous, courseId],
      );
      setEnrollSuccess(true);
      setEnrollMessage(response.data?.message || "Enrollment successful.");
    } catch (error) {
      console.error("Course enrollment/payment failed:", error);

      setEnrollSuccess(false);
      setEnrollMessage(
        "Unable to start enrollment or payment. Please try again.",
      );
    } finally {
      setEnrollingId("");
    }
  }

  function resetFilters() {
    setSearch("");
    setCategory("");
    setDifficulty("");
    setPage(1);
    setEnrollMessage("");
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:py-12">
      <div className="mx-auto max-w-7xl space-y-8">
        <CourseCatalogHeader />

        <CourseFilters
          search={search}
          category={category}
          difficulty={difficulty}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          onCategoryChange={(value) => {
            setCategory(value);
            setPage(1);
          }}
          onDifficultyChange={(value) => {
            setDifficulty(value);
            setPage(1);
          }}
          onReset={resetFilters}
        />

        <section aria-label="Course results">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Available courses
              </h2>
              <p
                className="mt-1 text-sm text-muted-foreground"
                aria-live="polite"
              >
                {pagination.total} course(s) found
              </p>
            </div>

            {loading && (
              <p role="status" className="text-sm text-muted-foreground">
                Loading courses...
              </p>
            )}
          </div>

          {error && (
            <div
              className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6"
              role="alert"
            >
              <p className="text-sm text-destructive">{error}</p>

              <button
                type="button"
                onClick={() => setRetryCount((count) => count + 1)}
                className="mt-3 text-sm font-semibold text-primary hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {!error && !loading && courses.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
              <h3 className="text-lg font-bold">No courses found</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                No published courses match your filters. Try changing your
                search criteria.
              </p>
            </div>
          )}

          {!error && courses.length > 0 && (
            <CourseGrid
              courses={courses}
              enrollingId={enrollingId}
              enrolledCourseIds={enrolledCourseIds}
              onEnroll={(courseId) => void handleEnroll(courseId)}
            />
          )}

          {enrollMessage && (
            <p
              className={`mt-6 text-sm ${
                enrollSuccess ? "text-green-600" : "text-destructive"
              }`}
              role="status"
            >
              {enrollMessage}{" "}
              {enrollSuccess && (
                <Link
                  to="/my-courses"
                  className="font-semibold underline underline-offset-4"
                >
                  View My Courses
                </Link>
              )}
            </p>
          )}

          {!error && (
            <CoursePagination
              page={page}
              totalPages={pagination.totalPages}
              loading={loading}
              onPageChange={setPage}
            />
          )}
        </section>
      </div>
    </main>
  );
}
