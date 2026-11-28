import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRight, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomeHero() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = search.trim();
    navigate(
      query ? `/courses?search=${encodeURIComponent(query)}` : "/courses",
    );
  };

  return (
    <section className="relative overflow-hidden bg-background">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28">
        <div className="space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-medium text-primary">
            <Sparkles size={16} />
            Learn something new every day
          </div>

          <div className="space-y-5">
            <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Learn skills.
              <span className="block text-primary">Build your future.</span>
            </h1>

            <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Discover practical courses, improve your skills and take the next
              step in your learning journey with Coder Bari LMS.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="flex max-w-xl items-center gap-2 rounded-xl border border-border bg-card p-2 shadow-sm"
          >
            <Search className="ml-2 shrink-0 text-muted-foreground" size={20} />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="What do you want to learn?"
              className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              aria-label="Search courses"
            />

            <Button type="submit" className="shrink-0">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => navigate("/courses")}>
              Explore Courses <ArrowRight size={18} />
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate("/register")}
            >
              Get Started
            </Button>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-5 rounded-[2rem] bg-primary/10 blur-3xl" />

          <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-xl sm:p-8">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Your learning journey
                </p>
                <h2 className="mt-1 text-xl font-bold">Start growing today</h2>
              </div>
              <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Sparkles size={25} />
              </div>
            </div>

            <div className="space-y-4">
              {[
                {
                  icon: "💻",
                  title: "Web Development",
                  detail: "Build real-world projects",
                },
                {
                  icon: "🤖",
                  title: "Artificial Intelligence",
                  detail: "Explore modern AI skills",
                },
                {
                  icon: "📊",
                  title: "Data Science",
                  detail: "Learn with practical examples",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center gap-4 rounded-2xl border border-border p-4 transition-colors hover:bg-muted/50"
                >
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-2xl">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                  <ArrowRight
                    className="ml-auto shrink-0 text-muted-foreground"
                    size={18}
                  />
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl bg-primary p-5 text-primary-foreground">
              <p className="text-sm opacity-80">Your next step starts here</p>
              <p className="mt-1 text-xl font-bold">Learn. Practice. Grow.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
