import { BookOpen, GraduationCap, Sparkles } from "lucide-react";
import { Link } from "react-router";

interface MyCoursesHeaderProps {
  totalCourses: number;
  completedCourses: number;
}

export default function MyCoursesHeader({
  totalCourses,
  completedCourses,
}: MyCoursesHeaderProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-9">
      <div className="absolute -right-16 -top-20 size-64 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
            <Sparkles size={14} />
            Your learning journey
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            My Learning
          </h1>

          <p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-base">
            Pick up where you left off, track your progress and keep building
            your skills.
          </p>

          <Link
            to="/courses"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            <BookOpen size={17} />
            Explore Courses
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:min-w-56">
          <div className="rounded-2xl border border-border bg-background/80 p-4">
            <GraduationCap size={20} className="text-primary" />
            <p className="mt-3 text-2xl font-bold">{totalCourses}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Enrolled courses
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-background/80 p-4">
            <Sparkles size={20} className="text-primary" />
            <p className="mt-3 text-2xl font-bold">{completedCourses}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Completed courses
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
