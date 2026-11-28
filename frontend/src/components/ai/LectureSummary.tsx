import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
} from "lucide-react";
import { aiService } from "@/services/ai.service";

interface LectureSummaryProps {
  lectureId: string;
}

interface SummaryData {
  lecture_id: string;
  lecture_title: string;
  summary: string;
}

export default function LectureSummary({ lectureId }: LectureSummaryProps) {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateSummary = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await aiService.summarizeLecture(lectureId);

      if (!response?.data?.summary) {
        throw new Error("Summary was not returned.");
      }

      setSummary(response.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Could not generate lecture summary.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-gradient-to-r from-primary/[0.08] to-transparent px-5 py-5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-primary p-3 text-primary-foreground shadow-sm shadow-primary/20">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h3 className="font-bold tracking-tight">AI Lecture Summary</h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                <Sparkles className="h-3 w-3" />
                Smart notes
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Turn this lecture into concise, easy-to-review notes.
            </p>
          </div>
        </div>

        <button
          onClick={generateSummary}
          disabled={loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {loading ? "Generating..." : "Generate Summary"}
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

        {summary ? (
          <div className="rounded-2xl border border-border bg-muted/25 p-4 sm:p-5">
            <div className="mb-4 flex items-start gap-3 border-b border-border pb-4">
              <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Summary ready
                </div>
                <h4 className="font-bold leading-6">{summary.lecture_title}</h4>
              </div>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/90">
              {summary.summary}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-muted/20 px-5 py-8 text-center">
            <div className="mb-3 rounded-2xl bg-primary/10 p-3 text-primary">
              <FileText className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold">
              Your lecture notes will appear here
            </p>
            <p className="mt-1 max-w-md text-xs leading-5 text-muted-foreground">
              Generate a summary to get a concise version of the key lecture
              content for revision.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
