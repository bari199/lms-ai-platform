import { BookOpen, GraduationCap, LoaderCircle } from "lucide-react";
import { Link } from "react-router";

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
  enrolled: boolean;
  disabled: boolean;
  onEnroll: (courseId: string) => void;
}

export default function CourseCard({
  course,
  enrolling,
  enrolled,
  disabled,
  onEnroll,
}: CourseCardProps) {
  const price = Number(course.price);
  const validPrice = Number.isFinite(price);
  const isFree = validPrice && price === 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/8] overflow-hidden bg-muted">
        {course.thumbnail_url ? (
          <img
            src={course.thumbnail_url}
            alt={course.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen size={30} className="text-muted-foreground/50" />
          </div>
        )}

        {course.category && (
          <span className="absolute left-2 top-2 max-w-[70%] truncate rounded-md bg-background/95 px-2 py-1 text-[10px] font-semibold shadow-sm">
            {course.category}
          </span>
        )}

        {course.difficulty && (
          <span className="absolute bottom-2 right-2 rounded-md bg-background/95 px-2 py-1 text-[10px] font-semibold capitalize shadow-sm">
            {course.difficulty}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h2 className="line-clamp-2 min-h-10 text-sm font-bold leading-5 tracking-tight group-hover:text-primary">
          {course.title}
        </h2>

        <p className="mt-1.5 line-clamp-2 min-h-8 text-xs leading-4 text-muted-foreground">
          {course.description || "No course description available."}
        </p>

        <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
          <div>
            <p className="text-[10px] text-muted-foreground">
              {enrolled ? "Course access" : "Course price"}
            </p>
            <p className="text-base font-bold">
              {enrolled
                ? "Purchased"
                : !validPrice
                  ? "Unavailable"
                  : isFree
                    ? "Free"
                    : `₹${price.toLocaleString("en-IN")}`}
            </p>
          </div>

          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <GraduationCap size={18} />
          </div>
        </div>

        {enrolled ? (
          <Link
            to={`/courses/${course.id}/learn`}
            className="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            View Course
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => onEnroll(course.id)}
            disabled={disabled || enrolling || !validPrice}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enrolling ? (
              <>
                <LoaderCircle size={14} className="animate-spin" />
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
        )}
      </div>
    </article>
  );
}
