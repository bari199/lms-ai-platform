import { BookOpen, Sparkles } from "lucide-react";

export default function CourseCatalogHeader() {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-card px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
      <div className="absolute -right-16 -top-20 size-48 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative max-w-2xl space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
          <Sparkles size={14} />
          Expand your knowledge
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
            Explore courses.
            <span className="block text-primary">Learn without limits.</span>
          </h1>

          <p className="max-w-xl text-xs leading-5 text-muted-foreground sm:text-sm sm:leading-6">
            Discover courses, develop practical skills and find the right
            learning path for your future.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
          <BookOpen size={16} className="text-primary" />
          Explore our learning library
        </div>
      </div>
    </section>
  );
}
