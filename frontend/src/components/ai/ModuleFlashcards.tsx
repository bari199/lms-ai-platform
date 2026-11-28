import { useState } from "react";
import {
  Layers,
  ClipboardList,
  Sparkles,
  Loader2,
  Eye,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  CheckCircle2,
} from "lucide-react";
import { aiService } from "@/services/ai.service";

interface Module {
  id: string;
  title: string;
}

interface Flashcard {
  question: string;
  answer: string;
}

interface ModuleFlashcardsProps {
  modules: Module[];
}

export default function ModuleFlashcards({ modules }: ModuleFlashcardsProps) {
  const [moduleId, setModuleId] = useState(modules[0]?.id ?? "");
  const [cardCount, setCardCount] = useState("5");
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [moduleTitle, setModuleTitle] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateFlashcards = async () => {
    if (!moduleId) {
      setError("Please select a module.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setFlashcards([]);
      setCurrentIndex(0);
      setShowAnswer(false);

      const response = await aiService.generateFlashcards(
        moduleId,
        Number(cardCount),
      );

      // Supports both direct and wrapped API responses.
      const result = response?.data?.flashcards
        ? response.data
        : response?.flashcards
          ? response
          : response?.data?.data;

      if (
        !Array.isArray(result?.flashcards) ||
        result.flashcards.length === 0
      ) {
        throw new Error("No flashcards were returned.");
      }

      setFlashcards(result.flashcards);
      setModuleTitle(result.module_title || "");
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Could not generate flashcards.",
      );
    } finally {
      setLoading(false);
    }
  };

  const currentCard = flashcards[currentIndex];

  const goToNext = () => {
    if (currentIndex < flashcards.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setShowAnswer(false);
    }
  };

  const goToPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setShowAnswer(false);
    }
  };

  const flipCard = () => {
    setShowAnswer((prev) => !prev);
  };

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Header */}
      <div className="border-b border-border bg-gradient-to-r from-primary/[0.08] via-primary/[0.04] to-transparent px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-primary p-3 text-primary-foreground shadow-sm">
            <Layers className="h-6 w-6" />
          </div>

          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold tracking-tight">
                AI Flashcards
              </h3>

              <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                <Sparkles className="h-3 w-3" />
                AI powered
              </span>
            </div>

            <p className="text-sm leading-6 text-muted-foreground">
              Quickly revise important concepts with AI-generated flashcards.
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {/* Controls */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="flashcard-module"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <ClipboardList className="h-4 w-4 text-primary" />
              Select module
            </label>

            <select
              id="flashcard-module"
              value={moduleId}
              onChange={(event) => setModuleId(event.target.value)}
              disabled={loading || modules.length === 0}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60"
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
              htmlFor="flashcard-count"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <Layers className="h-4 w-4 text-primary" />
              Number of cards
            </label>

            <select
              id="flashcard-count"
              value={cardCount}
              onChange={(event) => setCardCount(event.target.value)}
              disabled={loading}
              className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-60"
            >
              {[5, 6, 7, 8, 9, 10].map((count) => (
                <option key={count} value={count}>
                  {count} Cards
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={generateFlashcards}
          disabled={loading || modules.length === 0}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}

          {loading ? "Generating Flashcards..." : "Generate Flashcards"}
        </button>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        {modules.length === 0 && (
          <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            No modules are available.
          </p>
        )}

        {/* Flashcard Viewer */}
        {currentCard && (
          <div className="mt-6 rounded-2xl border border-border bg-muted/20 p-4 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold">
                Module:{" "}
                <span className="text-primary">
                  {moduleTitle ||
                    modules.find((module) => module.id === moduleId)?.title}
                </span>
              </p>

              <span className="text-sm font-medium text-muted-foreground">
                Card {currentIndex + 1} of {flashcards.length}
              </span>
            </div>

            {/* Progress */}
            <div className="mb-6 h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{
                  width: `${((currentIndex + 1) / flashcards.length) * 100}%`,
                }}
              />
            </div>

            {/* Card */}
            <div className="flex min-h-[250px] flex-col items-center justify-center rounded-2xl border-2 border-primary/20 bg-card p-6 text-center shadow-sm sm:p-10">
              <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
                {showAnswer ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <HelpCircle className="h-4 w-4" />
                )}
                {showAnswer ? "Answer" : "Question"}
              </span>

              <p className="max-w-2xl text-xl font-semibold leading-relaxed sm:text-2xl">
                {showAnswer ? currentCard.answer : currentCard.question}
              </p>
            </div>

            {/* Reveal Answer */}
            <button
              onClick={flipCard}
              className="mx-auto mt-5 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
            >
              {showAnswer ? (
                <>
                  <RotateCcw className="h-4 w-4" />
                  Show Question
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" />
                  Show Answer
                </>
              )}
            </button>

            {/* Navigation */}
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-5">
              <button
                onClick={goToPrevious}
                disabled={currentIndex === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <button
                onClick={goToNext}
                disabled={currentIndex === flashcards.length - 1}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
