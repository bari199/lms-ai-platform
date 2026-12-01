import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";

interface CourseFiltersProps {
  search: string;
  category: string;
  difficulty: string;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onDifficultyChange: (value: string) => void;
  onReset: () => void;
}

export default function CourseFilters({
  search,
  category,
  difficulty,
  onSearchChange,
  onCategoryChange,
  onDifficultyChange,
  onReset,
}: CourseFiltersProps) {
  return (
    <section
      aria-label="Course filters"
      className="rounded-xl border border-border bg-card p-3 sm:p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-primary" />
          <h2 className="text-sm font-semibold">Find your course</h2>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <RotateCcw size={15} />
          Reset filters
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div className="min-w-0 space-y-1.5">
          <label htmlFor="course-search" className="text-xs font-medium">
            Search courses
          </label>

          <div className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 transition-colors focus-within:border-primary">
            <Search size={16} className="shrink-0 text-muted-foreground" />

            <input
              id="course-search"
              type="search"
              placeholder="What do you want to learn?"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="min-w-0 space-y-1.5">
          <label htmlFor="course-category" className="text-xs font-medium">
            Category
          </label>

          <input
            id="course-category"
            type="text"
            placeholder="e.g. Programming"
            value={category}
            onChange={(event) => onCategoryChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
          />
        </div>

        <div className="min-w-0 space-y-1.5">
          <label htmlFor="course-difficulty" className="text-xs font-medium">
            Difficulty level
          </label>

          <select
            id="course-difficulty"
            value={difficulty}
            onChange={(event) => onDifficultyChange(event.target.value)}
            className="h-10 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-primary"
          >
            <option value="">All difficulty levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>
    </section>
  );
}
