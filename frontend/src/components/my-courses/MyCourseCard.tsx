import {
  Award,
  BookOpen,
  CalendarDays,
  Download,
  ExternalLink,
} from "lucide-react";
import { Link } from "react-router";

interface Enrollment {
  enrollment_id: string;
  course_id: string;
  enrolled_at: string;
  progress_percentage: number | string;
  title: string;
  description: string | null;
  category: string | null;
  difficulty: string | null;
  thumbnail_url: string | null;
}

interface Certificate {
  id: string;
  course_id: string;
  certificate_url: string;
  issued_at: string;
}

interface MyCourseCardProps {
  course: Enrollment;
  certificate?: Certificate;
  downloading: boolean;
  onDownloadCertificate: (certificateId: string) => void;
}

export default function MyCourseCard({
  course,
  certificate,
  downloading,
  onDownloadCertificate,
}: MyCourseCardProps) {
  const progress = Math.min(
    100,
    Math.max(0, Number(course.progress_percentage) || 0),
  );

  return (
    <article className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
      <div className="relative h-48 overflow-hidden bg-muted">
        {course.thumbnail_url ? (
          <img
            src={course.thumbnail_url}
            alt={course.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen size={42} className="text-muted-foreground" />
          </div>
        )}

        {certificate && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1.5 text-xs font-bold text-primary shadow-sm">
            <Award size={14} />
            Completed
          </span>
        )}
      </div>

      <div className="p-5">
        <div className="flex flex-wrap gap-2">
          {course.category && (
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {course.category}
            </span>
          )}

          {course.difficulty && (
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize text-muted-foreground">
              {course.difficulty}
            </span>
          )}
        </div>

        <h2 className="mt-4 line-clamp-2 text-lg font-bold tracking-tight">
          {course.title}
        </h2>

        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
          {course.description || "No course description available."}
        </p>

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Your progress</span>
            <span className="font-bold text-primary">{progress}%</span>
          </div>

          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label={`${course.title} progress`}
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {certificate && (
          <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-primary">
              <Award size={17} />
              Certificate earned
            </div>

            <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <CalendarDays size={14} />
              Issued:{" "}
              {new Date(certificate.issued_at).toLocaleDateString("en-IN")}
            </p>

            <button
              type="button"
              onClick={() => onDownloadCertificate(certificate.id)}
              disabled={downloading}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={16} />
              {downloading ? "Downloading..." : "Download Certificate"}
            </button>
          </div>
        )}

        <Link
          to={`/courses/${course.course_id}/learn`}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary"
        >
          {certificate ? "Review Course" : "Continue Learning"}
          <ExternalLink size={15} />
        </Link>

        {!certificate && (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Complete all course lectures to earn your certificate.
          </p>
        )}

        <p className="mt-4 text-xs text-muted-foreground">
          Enrolled: {new Date(course.enrolled_at).toLocaleDateString("en-IN")}
        </p>
      </div>
    </article>
  );
}
