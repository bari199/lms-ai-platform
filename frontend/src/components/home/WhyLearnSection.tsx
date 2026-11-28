import {
  BookOpenCheck,
  BrainCircuit,
  GraduationCap,
  Trophy,
} from "lucide-react";

const benefits = [
  {
    icon: BookOpenCheck,
    title: "Practical Learning",
    description:
      "Learn through structured courses and practical learning materials.",
  },
  {
    icon: BrainCircuit,
    title: "AI-Powered Learning",
    description:
      "Get assistance from AI-powered learning tools and personalized guidance.",
  },
  {
    icon: GraduationCap,
    title: "Learn at Your Pace",
    description:
      "Access your learning materials and continue your journey at your own pace.",
  },
  {
    icon: Trophy,
    title: "Track Your Progress",
    description:
      "Monitor your learning progress and celebrate your achievements.",
  },
];

export default function WhyLearnSection() {
  return (
    <section className="bg-background py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-2xl space-y-4 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Why choose us
          </p>

          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need to grow your skills
          </h2>

          <p className="leading-7 text-muted-foreground">
            A learning experience designed to help you build knowledge, practice
            new skills and move forward with confidence.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <div
                key={benefit.title}
                className="group rounded-2xl border border-border bg-card p-7 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              >
                <div className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon size={27} strokeWidth={1.8} />
                </div>

                <h3 className="mb-3 text-lg font-bold">{benefit.title}</h3>

                <p className="text-sm leading-7 text-muted-foreground">
                  {benefit.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
