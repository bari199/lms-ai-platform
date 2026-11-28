import { useNavigate } from "react-router";
import { ArrowRight, GraduationCap, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomeCTA() {
  const navigate = useNavigate();

  return (
    <section className="px-4 py-16 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-primary px-6 py-14 text-primary-foreground sm:px-12 sm:py-20">
        <div className="absolute -right-20 -top-24 size-72 rounded-full border-[40px] border-white/10" />
        <div className="absolute -bottom-32 -left-16 size-80 rounded-full bg-white/10 blur-3xl" />

        <div className="relative mx-auto max-w-3xl space-y-6 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white/15">
            <GraduationCap size={30} />
          </div>

          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-medium">
              <Sparkles size={15} />
              Your journey starts here
            </div>

            <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              Ready to start learning?
            </h2>

            <p className="mx-auto max-w-xl leading-7 text-primary-foreground/80">
              Explore courses, develop practical skills and take the next step
              towards your goals with Coder Bari LMS.
            </p>
          </div>

          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
            <Button
              size="lg"
              variant="secondary"
              className="font-semibold"
              onClick={() => navigate("/register")}
            >
              Join Us Today <ArrowRight size={18} />
            </Button>

            <Button
              size="lg"
              variant="outline"
              className="border-white/40 bg-transparent font-semibold text-white hover:bg-white/10 hover:text-white"
              onClick={() => navigate("/courses")}
            >
              Explore Courses
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
