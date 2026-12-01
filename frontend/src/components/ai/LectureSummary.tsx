import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
} from "lucide-react";
import { aiService } from "@/services/ai.service";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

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
    <Card className="mt-4 overflow-hidden rounded-xl">
      <CardHeader className="border-b bg-gradient-to-r from-primary/[0.08] to-transparent p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="mb-0.5 flex flex-wrap items-center gap-2">
                <h3 className="font-semibold tracking-tight">
                  AI Lecture Summary
                </h3>
                <Badge
                  variant="secondary"
                  className="gap-1 px-2 py-0 text-[10px] font-semibold text-primary"
                >
                  <Sparkles className="h-3 w-3" />
                  Smart notes
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Turn this lecture into concise, easy-to-review notes.
              </p>
            </div>
          </div>

          <Button onClick={generateSummary} disabled={loading}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {loading ? "Generating..." : "Generate Summary"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-4 sm:p-5">
        {error && (
          <Alert variant="destructive" role="alert">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {summary ? (
          <div className="rounded-xl border bg-muted/25 p-4 sm:p-5">
            <div className="mb-4 flex items-start gap-3 border-b pb-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-0.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Summary ready
                </div>
                <h4 className="font-semibold leading-6">
                  {summary.lecture_title}
                </h4>
              </div>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-6 text-foreground/90">
              {summary.summary}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed bg-muted/20 px-4 py-8 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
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
      </CardContent>
    </Card>
  );
}
