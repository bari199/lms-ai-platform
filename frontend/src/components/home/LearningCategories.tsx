import { Link } from "react-router";
import {
  Code2,
  BrainCircuit,
  Database,
  Palette,
  BriefcaseBusiness,
  Smartphone,
  ArrowUpRight,
} from "lucide-react";

const categories = [
  {
    title: "Web Development",
    description: "Build modern websites and applications",
    icon: Code2,
  },
  {
    title: "AI & Machine Learning",
    description: "Explore artificial intelligence",
    icon: BrainCircuit,
  },
  {
    title: "Data Science",
    description: "Discover insights from data",
    icon: Database,
  },
  {
    title: "UI/UX Design",
    description: "Create beautiful user experiences",
    icon: Palette,
  },
  {
    title: "Business & Management",
    description: "Develop professional skills",
    icon: BriefcaseBusiness,
  },
  {
    title: "Mobile Development",
    description: "Create Android and iOS applications",
    icon: Smartphone,
  },
];

export default function LearningCategories() {
  return (
    <section className="border-y border-border/60 bg-muted/30 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-3">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">
              Explore by interest
            </p>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Explore our learning categories
            </h2>

            <p className="max-w-xl text-muted-foreground">
              Find the right learning path and develop skills that matter for
              your future.
            </p>
          </div>

          <Link
            to="/courses"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
          >
            View all courses
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <Link
                key={category.title}
                to={`/courses?category=${encodeURIComponent(category.title)}`}
                className="group flex items-center gap-5 rounded-2xl border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              >
                <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon size={26} strokeWidth={1.8} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold tracking-tight">
                    {category.title}
                  </h3>

                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {category.description}
                  </p>
                </div>

                <ArrowUpRight
                  size={18}
                  className="shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-primary"
                />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
