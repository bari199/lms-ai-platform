import { BookOpen, Sparkles } from "lucide-react";

export default function CourseCatalogHeader() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-10 sm:px-10 sm:py-14">
      <div className="absolute -right-16 -top-20 size-64 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative max-w-2xl space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
          <Sparkles size={16} />
          Expand your knowledge
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            Explore courses.
            <span className="block text-primary">Learn without limits.</span>
          </h1>

          <p className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
            Discover courses, develop practical skills and find the right
            learning path for your future.
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <BookOpen size={18} className="text-primary" />
          Explore our learning library
        </div>
      </div>
    </section>
  );
}
