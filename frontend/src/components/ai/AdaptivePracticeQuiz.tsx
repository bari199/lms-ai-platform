import { useState } from "react";
import { useNavigate } from "react-router";
import {
  Brain,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Sparkles,
  Target,
} from "lucide-react";
import { aiService } from "@/services/ai.service";

interface Module {
  id: string;
  title: string;
}

interface AdaptivePracticeQuizProps {
  modules: Module[];
}

export default function AdaptivePracticeQuiz({
  modules,
}: AdaptivePracticeQuizProps) {
  const navigate = useNavigate();

  const [moduleId, setModuleId] = useState(modules[0]?.id ?? "");
  const [questionCount, setQuestionCount] = useState("5");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateQuiz = async () => {
    if (!moduleId) {
      setError("Please select a module.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await aiService.generatePracticeQuiz(
        moduleId,
        Number(questionCount),
      );

      const quiz = response?.data;

      if (!quiz?.id) {
        throw new Error("Quiz was generated but its ID was not returned.");
      }

      navigate(`/quizzes/${quiz.id}/attempt`);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Could not generate practice quiz.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mt-4 overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm">
      <div className="border-b border-border bg-gradient-to-r from-primary/[0.08] via-primary/[0.04] to-transparent px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-primary p-2.5 text-primary-foreground shadow-sm shadow-primary/20">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight">
                  Adaptive Practice Quiz
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  <Sparkles className="h-3 w-3" />
                  AI powered
                </span>
              </div>
              <p className="max-w-xl text-sm leading-5 text-muted-foreground">
                Practice a course module with questions tailored to your
                learning performance.
              </p>
            </div>
          </div>
          <div className="hidden rounded-xl border border-border/70 bg-background/80 p-3 text-primary sm:block">
            <Target className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="practice-module"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <ClipboardList className="h-4 w-4 text-primary" />
              Select module
            </label>
            <select
              id="practice-module"
              value={moduleId}
              onChange={(event) => setModuleId(event.target.value)}
              disabled={loading || modules.length === 0}
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {modules.map((module) => (
                <option key={module.id} value={module.id}>
                  {module.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="practice-question-count"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <CheckCircle2 className="h-4 w-4 text-primary" />
              Number of questions
            </label>
            <select
              id="practice-question-count"
              value={questionCount}
              onChange={(event) => setQuestionCount(event.target.value)}
              disabled={loading}
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {[5, 6, 7, 8, 9, 10].map((count) => (
                <option key={count} value={count}>
                  {count} Questions
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold">
              Ready to test your knowledge?
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Choose your module and start a focused practice session.
            </p>
          </div>
          <button
            onClick={generateQuiz}
            disabled={loading || modules.length === 0}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {loading ? "Generating Quiz..." : "Generate Practice Quiz"}
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        {modules.length === 0 && (
          <p className="mt-4 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
            No modules are available for practice.
          </p>
        )}
      </div>
    </section>
  );
}
