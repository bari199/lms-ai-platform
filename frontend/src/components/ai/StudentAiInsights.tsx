import { useEffect, useState } from "react";
import {
  Activity,
  Brain,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { aiService } from "@/services/ai.service";

interface MasteryData {
  overall_mastery_score: number;
  total_attempts: number;
  modules: {
    module_id: string;
    module_title: string;
    mastery_score: number;
    mastery_level: string;
    recommended_difficulty: string;
  }[];
  strengths: string[];
  focus_areas: string[];
}

interface StudyPlanData {
  performance: {
    average_score: number;
    total_attempts: number;
  };
  study_plan: {
    summary: string;
    strengths: string[];
    focus_areas: {
      topic: string;
      reason: string;
      recommended_action: string;
    }[];
    weekly_plan: {
      day: string;
      topic: string;
      activity: string;
      duration_minutes: number;
    }[];
    weekly_goal: string;
  };
}

export default function StudentAiInsights() {
  const [mastery, setMastery] = useState<MasteryData | null>(null);
  const [plan, setPlan] = useState<StudyPlanData | null>(null);
  const [loadingMastery, setLoadingMastery] = useState(true);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [error, setError] = useState("");

  const loadMastery = async () => {
    try {
      setLoadingMastery(true);
      const response = await aiService.getMastery();
      setMastery(response?.data ?? null);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not load mastery data.");
    } finally {
      setLoadingMastery(false);
    }
  };

  const generatePlan = async () => {
    try {
      setLoadingPlan(true);
      setError("");

      const response = await aiService.generateStudyPlan();
      setPlan(response?.data ?? null);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Could not generate study plan. Submit a quiz first if you have no quiz history.",
      );
    } finally {
      setLoadingPlan(false);
    }
  };

  useEffect(() => {
    void loadMastery();
  }, []);

  return (
    <section className="mt-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Personalized learning
          </div>
          <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
            <Brain className="h-6 w-6 text-primary" />
            AI Learning Insights
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Understand your progress and discover what to focus on next.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
          <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold">Your learning performance</h3>
            <p className="text-xs text-muted-foreground">
              Mastery overview from your quiz activity
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {loadingMastery ? (
            <div className="flex items-center gap-3 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Loading mastery data...
            </div>
          ) : mastery ? (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-primary/15 bg-primary/[0.06] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-muted-foreground">
                      Overall mastery
                    </p>
                    <TrendingUp className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 text-3xl font-bold tracking-tight">
                    {mastery.overall_mastery_score}%
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Your current learning mastery score
                  </p>
                </div>

                <div className="rounded-2xl border border-border bg-muted/25 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-muted-foreground">
                      Quiz attempts
                    </p>
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 text-3xl font-bold tracking-tight">
                    {mastery.total_attempts}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Total completed quiz attempts
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="font-bold">Module mastery</h3>
                  <span className="text-xs text-muted-foreground">
                    {mastery.modules.length} modules
                  </span>
                </div>

                {mastery.modules.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                    Submit an approved quiz to start tracking your mastery.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {mastery.modules.map((module) => (
                      <div key={module.module_id}>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold">
                            {module.module_title}
                          </span>
                          <span className="text-sm font-bold tabular-nums text-primary">
                            {module.mastery_score}%
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, module.mastery_score),
                              )}%`,
                            }}
                          />
                        </div>
                        <p className="mt-2 text-xs capitalize text-muted-foreground">
                          {module.mastery_level} · Recommended:{" "}
                          {module.recommended_difficulty.replaceAll("_", " ")}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div className="rounded-xl border border-border p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    Strengths
                  </h3>
                  {mastery.strengths.length ? (
                    <ul className="space-y-2">
                      {mastery.strengths.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-sm text-muted-foreground"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No strengths identified yet.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-border p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-semibold">
                    <Target className="h-4 w-4 text-primary" />
                    Focus areas
                  </h3>
                  {mastery.focus_areas.length ? (
                    <ul className="space-y-2">
                      {mastery.focus_areas.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-sm text-muted-foreground"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No focus areas identified yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
              Mastery data is not available yet.
            </p>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-gradient-to-r from-primary/[0.08] to-transparent px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary p-2.5 text-primary-foreground shadow-sm shadow-primary/20">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold">Personalized AI Study Plan</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                A seven-day plan based on your quiz performance
              </p>
            </div>
          </div>

          <button
            onClick={generatePlan}
            disabled={loadingPlan}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loadingPlan ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {loadingPlan ? "Generating..." : "Generate My Study Plan"}
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          {plan ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-primary/15 bg-primary/[0.06] p-4 sm:p-5">
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-primary">
                  <Target className="h-4 w-4" />
                  Your weekly goal
                </div>
                <p className="font-semibold leading-6">
                  {plan.study_plan.weekly_goal}
                </p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {plan.study_plan.summary}
                </p>
              </div>

              <div>
                <div className="mb-3 flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  <h4 className="font-bold">Your 7-day learning schedule</h4>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {plan.study_plan.weekly_plan.map((day, index) => (
                    <div
                      key={`${day.day}-${index}`}
                      className="rounded-xl border border-border bg-card p-4 transition hover:border-primary/30"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                          {day.day}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock3 className="h-3.5 w-3.5" />
                          {day.duration_minutes} minutes
                        </span>
                      </div>
                      <p className="font-semibold">{day.topic}</p>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {day.activity}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  <h4 className="font-bold">Recommended focus</h4>
                </div>
                <div className="space-y-3">
                  {plan.study_plan.focus_areas.map((area, index) => (
                    <div
                      key={`${area.topic}-${index}`}
                      className="rounded-xl border border-border p-4"
                    >
                      <p className="font-semibold">{area.topic}</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {area.reason}
                      </p>
                      <div className="mt-3 rounded-lg bg-muted/40 p-3">
                        <p className="text-xs font-bold text-primary">
                          Recommended action
                        </p>
                        <p className="mt-1 text-sm leading-6">
                          {area.recommended_action}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-muted/20 px-5 py-8 text-center">
              <div className="mb-3 rounded-2xl bg-primary/10 p-3 text-primary">
                <CalendarDays className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold">
                Your personalized study plan will appear here
              </p>
              <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">
                Generate a plan to see your weekly goal, daily activities, and
                recommended focus areas.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
