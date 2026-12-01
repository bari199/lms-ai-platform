import { useState } from "react";
import {
  AlertCircle,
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    <Card className="mt-4 overflow-hidden rounded-xl">
      {/* Header */}
      <CardHeader className="border-b bg-gradient-to-r from-primary/[0.08] via-primary/[0.04] to-transparent p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Layers className="h-5 w-5" />
          </div>

          <div>
            <div className="mb-0.5 flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold tracking-tight">
                AI Flashcards
              </h3>

              <Badge
                variant="secondary"
                className="gap-1 px-2 py-0 text-[10px] font-semibold text-primary"
              >
                <Sparkles className="h-3 w-3" />
                AI powered
              </Badge>
            </div>

            <p className="text-sm leading-6 text-muted-foreground">
              Quickly revise important concepts with AI-generated flashcards.
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        {/* Controls */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label
              htmlFor="flashcard-module"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <ClipboardList className="h-4 w-4 text-primary" />
              Select module
            </Label>

            <Select
              value={moduleId}
              onValueChange={(value) => {
                if (value !== null) setModuleId(value);
              }}
              disabled={loading || modules.length === 0}
            >
              <SelectTrigger id="flashcard-module" className="h-10 w-full">
                <SelectValue placeholder="Choose a module" />
              </SelectTrigger>
              <SelectContent>
                {modules.map((module) => (
                  <SelectItem key={module.id} value={module.id}>
                    {module.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="flashcard-count"
              className="flex items-center gap-2 text-sm font-semibold"
            >
              <Layers className="h-4 w-4 text-primary" />
              Number of cards
            </Label>

            <Select
              value={cardCount}
              onValueChange={(value) => {
                if (value !== null) setCardCount(value);
              }}
              disabled={loading}
            >
              <SelectTrigger id="flashcard-count" className="h-10 w-full">
                <SelectValue placeholder="Select count" />
              </SelectTrigger>
              <SelectContent>
                {[5, 6, 7, 8, 9, 10].map((count) => (
                  <SelectItem key={count} value={String(count)}>
                    {count} Cards
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          onClick={generateFlashcards}
          disabled={loading || modules.length === 0}
          className="mt-5 w-full"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}

          {loading ? "Generating Flashcards..." : "Generate Flashcards"}
        </Button>

        {error && (
          <Alert variant="destructive" role="alert" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {modules.length === 0 && (
          <p className="mt-4 rounded-xl border border-dashed bg-muted/30 p-4 text-sm text-muted-foreground">
            No modules are available.
          </p>
        )}

        {/* Flashcard Viewer */}
        {currentCard && (
          <div className="mt-6 rounded-xl border bg-muted/20 p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold">
                Module:{" "}
                <span className="text-primary">
                  {moduleTitle ||
                    modules.find((module) => module.id === moduleId)?.title}
                </span>
              </p>

              <Badge variant="outline" className="font-medium">
                Card {currentIndex + 1} of {flashcards.length}
              </Badge>
            </div>

            {/* Progress */}
            <Progress
              value={((currentIndex + 1) / flashcards.length) * 100}
              className="mb-6 h-2"
            />

            {/* Card */}
            <div
              className={`flex min-h-[220px] flex-col items-center justify-center rounded-2xl border-2 bg-card p-6 text-center shadow-sm transition-colors sm:p-10 ${
                showAnswer
                  ? "border-emerald-500/30 bg-emerald-500/[0.03]"
                  : "border-primary/20"
              }`}
            >
              <Badge
                variant="secondary"
                className={`mb-4 gap-2 px-3 py-1 text-xs font-semibold ${
                  showAnswer ? "text-emerald-600" : "text-primary"
                }`}
              >
                {showAnswer ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <HelpCircle className="h-4 w-4" />
                )}
                {showAnswer ? "Answer" : "Question"}
              </Badge>

              <p className="max-w-2xl break-words text-lg font-semibold leading-relaxed sm:text-xl">
                {showAnswer ? currentCard.answer : currentCard.question}
              </p>
            </div>

            {/* Reveal Answer */}
            <div className="mt-5 flex justify-center">
              <Button onClick={flipCard} className="min-w-40">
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
              </Button>
            </div>

            {/* Navigation */}
            <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4">
              <Button
                variant="outline"
                onClick={goToPrevious}
                disabled={currentIndex === 0}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              <Button
                variant="outline"
                onClick={goToNext}
                disabled={currentIndex === flashcards.length - 1}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
