import type { Course } from "./CourseCard";
import CourseCard from "./CourseCard";

interface CourseGridProps {
  courses: Course[];
  enrollingId: string;
  enrolledCourseIds: string[];
  onEnroll: (courseId: string) => void;
}

export default function CourseGrid({
  courses,
  enrollingId,
  enrolledCourseIds,
  onEnroll,
}: CourseGridProps) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {courses.map((course) => (
        <CourseCard
          disabled={enrollingId !== ""}
          key={course.id}
          course={course}
          enrolling={enrollingId === course.id}
          enrolled={enrolledCourseIds.includes(course.id)}
          onEnroll={onEnroll}
        />
      ))}
    </div>
  );
}
