import { BookOpen, GraduationCap, LoaderCircle } from "lucide-react";

export interface Course {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  difficulty: string | null;
  thumbnail_url: string | null;
  price: number | string;
}

interface CourseCardProps {
  course: Course;
  enrolling: boolean;
  disabled: boolean;
  onEnroll: (courseId: string) => void;
}

export default function CourseCard({
  course,
  enrolling,
  disabled,
  onEnroll,
}: CourseCardProps) {
  const price = Number(course.price);
  const validPrice = Number.isFinite(price);
  const isFree = validPrice && price === 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl">
      <div className="relative aspect-video overflow-hidden bg-muted">
        {course.thumbnail_url ? (
          <img
            src={course.thumbnail_url}
            alt={course.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen size={42} className="text-muted-foreground/50" />
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {course.category && (
            <span className="rounded-lg bg-background/95 px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur">
              {course.category}
            </span>
          )}
        </div>

        {course.difficulty && (
          <span className="absolute bottom-3 right-3 rounded-lg bg-background/95 px-3 py-1 text-xs font-semibold capitalize shadow-sm backdrop-blur">
            {course.difficulty}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex-1 space-y-3">
          <h2 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight transition-colors group-hover:text-primary">
            {course.title}
          </h2>

          <p className="line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-muted-foreground">
            {course.description || "No course description available."}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
          <div>
            <p className="text-xs text-muted-foreground">Course price</p>
            <p className="mt-1 text-xl font-extrabold">
              {!validPrice
                ? "Unavailable"
                : isFree
                  ? "Free"
                  : `₹${price.toLocaleString("en-IN")}`}
            </p>
          </div>

          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <GraduationCap size={22} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onEnroll(course.id)}
          disabled={disabled || enrolling || !validPrice}
          className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {enrolling ? (
            <>
              <LoaderCircle size={17} className="animate-spin" />
              {isFree ? "Enrolling..." : "Redirecting to payment..."}
            </>
          ) : !validPrice ? (
            "Price unavailable"
          ) : isFree ? (
            "Enroll for Free"
          ) : (
            "Pay & Enroll"
          )}
        </button>
      </div>
    </article>
  );
}
