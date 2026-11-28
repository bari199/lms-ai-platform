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
      className="rounded-2xl border border-border bg-card p-5 shadow-sm"
    >
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={19} className="text-primary" />
          <h2 className="font-bold">Find your course</h2>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <RotateCcw size={15} />
          Reset filters
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <label htmlFor="course-search" className="text-sm font-medium">
            Search courses
          </label>

          <div className="flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-3 transition-colors focus-within:border-primary">
            <Search size={18} className="shrink-0 text-muted-foreground" />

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

        <div className="space-y-2">
          <label htmlFor="course-category" className="text-sm font-medium">
            Category
          </label>

          <input
            id="course-category"
            type="text"
            placeholder="e.g. Programming"
            value={category}
            onChange={(event) => onCategoryChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="course-difficulty" className="text-sm font-medium">
            Difficulty level
          </label>

          <select
            id="course-difficulty"
            value={difficulty}
            onChange={(event) => onDifficultyChange(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-primary"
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
