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
    <article className="group h-full w-full overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-shadow duration-150 hover:shadow-md">
      <div className="relative aspect-video overflow-hidden bg-muted">
        {course.thumbnail_url ? (
          <img
            src={course.thumbnail_url}
            alt={course.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen size={26} className="text-muted-foreground" />
          </div>
        )}

        {certificate && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-[10px] font-bold text-primary shadow-sm">
            <Award size={14} />
            Completed
          </span>
        )}
      </div>

      <div className="p-3">
        <div className="flex flex-wrap gap-2">
          {course.category && (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
              {course.category}
            </span>
          )}

          {course.difficulty && (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-medium capitalize text-muted-foreground">
              {course.difficulty}
            </span>
          )}
        </div>

        <h2 className="mt-2 line-clamp-2 min-h-9 text-[13px] font-bold leading-[18px] tracking-tight">
          {course.title}
        </h2>

        <p className="mt-1 line-clamp-2 min-h-8 text-[11px] leading-4 text-muted-foreground">
          {course.description || "No course description available."}
        </p>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Your progress</span>
            <span className="font-bold text-primary">{progress}%</span>
          </div>

          <div
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted"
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
          <div className="mt-2.5 rounded-lg border border-primary/20 bg-primary/5 p-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-primary">
              <Award size={17} />
              Certificate earned
            </div>

            <p className="mt-1.5 flex items-center gap-2 text-[10px] text-muted-foreground">
              <CalendarDays size={14} />
              Issued:{" "}
              {new Date(certificate.issued_at).toLocaleDateString("en-IN")}
            </p>

            <button
              type="button"
              onClick={() => onDownloadCertificate(certificate.id)}
              disabled={downloading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={16} />
              {downloading ? "Downloading..." : "Download Certificate"}
            </button>
          </div>
        )}

        <Link
          to={`/courses/${course.course_id}/learn`}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-[11px] font-semibold transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary"
        >
          {certificate ? "Review Course" : "Continue Learning"}
          <ExternalLink size={15} />
        </Link>

        {!certificate && (
          <p className="mt-2 text-center text-[10px] leading-4 text-muted-foreground">
            Complete all course lectures to earn your certificate.
          </p>
        )}

        <p className="mt-2 text-[10px] text-muted-foreground">
          Enrolled: {new Date(course.enrolled_at).toLocaleDateString("en-IN")}
        </p>
      </div>
    </article>
  );
}
