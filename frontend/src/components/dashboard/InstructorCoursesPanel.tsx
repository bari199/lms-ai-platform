import { BookOpen, ExternalLink, FolderOpen } from "lucide-react";
import { Link } from "react-router";

interface InstructorCourse {
  id: string;
  title: string;
  status: string;
}

interface InstructorCoursesPanelProps {
  courses: InstructorCourse[];
  loading: boolean;
  error: string;
}

export default function InstructorCoursesPanel({
  courses,
  loading,
  error,
}: InstructorCoursesPanelProps) {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            Your instructor courses
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your courses and track their approval status.
          </p>
        </div>

        <Link
          to="/instructor/courses"
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
        >
          <FolderOpen size={16} />
          Manage all
        </Link>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading your courses...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          {error}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center">
          <BookOpen size={30} className="mx-auto text-muted-foreground" />
          <h3 className="mt-3 font-semibold">No courses yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            You haven't created any courses yet.
          </p>
          <Link
            to="/instructor/courses/new"
            className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Create a course
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <div
              key={course.id}
              className="rounded-2xl border border-border bg-card p-5 transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <BookOpen size={19} />
                </div>

                <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold capitalize text-muted-foreground">
                  {course.status}
                </span>
              </div>

              <h3 className="mt-4 font-bold">{course.title}</h3>

              {course.status === "pending" && (
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Your course is awaiting admin approval. You can manage its
                  content after approval.
                </p>
              )}

              {course.status === "rejected" && (
                <p className="mt-2 text-sm leading-6 text-destructive">
                  Your course was rejected. Please contact the admin for further
                  instructions.
                </p>
              )}

              {course.status === "approved" && (
                <Link
                  to={`/instructor/courses/${course.id}/content`}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  Manage content
                  <ExternalLink size={14} />
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
