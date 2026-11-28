import { useEffect, useState } from "react";
import { Link } from "react-router";
import { BookOpen, RefreshCw } from "lucide-react";

import api from "@/services/api";
import MyCoursesHeader from "@/components/my-courses/MyCoursesHeader";
import MyCourseCard from "@/components/my-courses/MyCourseCard";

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

export default function MyCoursesPage() {
  const [courses, setCourses] = useState<Enrollment[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [downloadingId, setDownloadingId] = useState("");
  const [downloadError, setDownloadError] = useState("");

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

        if (active) {
          setCourses(enrollments);
        }

        if (gamificationResult.status === "fulfilled") {
          const certificateData = gamificationResult.value.data?.certificates;

          if (active && Array.isArray(certificateData)) {
            setCertificates(certificateData);
          }
        } else {
          console.error(
            "Failed to load certificates:",
            gamificationResult.reason,
          );
        }
      } catch (err) {
        console.error("Failed to load My Courses:", err);

        if (active) {
          setError("Could not load your courses. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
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
        {
          responseType: "blob",
        },
      );

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      downloadUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `certificate-${certificateId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Certificate download failed:", err);

      setDownloadError("Certificate download failed. Please try again.");
    } finally {
      if (downloadUrl) {
        window.setTimeout(() => {
          URL.revokeObjectURL(downloadUrl!);
        }, 1000);
      }

      setDownloadingId("");
    }
  }

  const completedCourses = courses.filter((course) =>
    certificates.some(
      (certificate) => certificate.course_id === course.course_id,
    ),
  ).length;

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <MyCoursesHeader
          totalCourses={courses.length}
          completedCourses={completedCourses}
        />

        {downloadError && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          >
            {downloadError}
          </p>
        )}

        {loading && (
          <div className="rounded-2xl border border-border bg-card p-12 text-center">
            <RefreshCw
              size={25}
              className="mx-auto animate-spin text-primary"
            />
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              Loading your courses...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          </div>
        )}

        {!loading && !error && courses.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
            <BookOpen size={40} className="mx-auto text-muted-foreground" />
            <h2 className="mt-4 text-xl font-bold">
              Your learning journey starts here
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              You haven't enrolled in any courses yet.
            </p>
            <Link
              to="/courses"
              className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Browse Courses
            </Link>
          </div>
        )}

        {!loading && !error && courses.length > 0 && (
          <section className="space-y-5">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Your enrolled courses
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Continue learning and make progress every day.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => {
                const certificate = certificates.find(
                  (item) => item.course_id === course.course_id,
                );

                return (
                  <MyCourseCard
                    key={course.enrollment_id}
                    course={course}
                    certificate={certificate}
                    downloading={downloadingId === certificate?.id}
                    onDownloadCertificate={handleDownloadCertificate}
                  />
                );
              })}
            </div>
          </section>
        )}

        <div className="border-t border-border pt-6">
          <Link
            to="/courses"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Explore more courses →
          </Link>
        </div>
      </div>
    </main>
  );
}
