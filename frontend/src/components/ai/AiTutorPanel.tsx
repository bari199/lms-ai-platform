import { useState } from "react";
import {
  AlertCircle,
  Bot,
  BookOpen,
  GraduationCap,
  Loader2,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import {
  aiService,
  type ExplanationMode,
  type AiSource,
} from "@/services/ai.service";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  content: string;
  sources?: AiSource[];
}

interface AiTutorPanelProps {
  courseId: string;
}

const modes: { value: ExplanationMode; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export default function AiTutorPanel({ courseId }: AiTutorPanelProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [mode, setMode] = useState<ExplanationMode>("intermediate");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleModeChange(nextMode: ExplanationMode) {
    if (nextMode === mode || loading) return;

    try {
      if (sessionId) {
        await aiService.updateMode(sessionId, nextMode);
      }
      setMode(nextMode);
      setError("");
    } catch {
      setError("Could not update explanation mode.");
    }
  }

  async function handleSend(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const question = input.trim();
    if (!question || loading || question.length > 4000) return;

    setInput("");
    setError("");
    setLoading(true);

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      sender: "user",
      content: question,
    };

    setMessages((previous) => [...previous, userMessage]);

    try {
      let currentSessionId = sessionId;

      if (!currentSessionId) {
        const sessionResponse = await aiService.createChatSession(
          courseId,
          mode,
        );

        currentSessionId = sessionResponse.data?.id;

        if (!currentSessionId) {
          throw new Error("Could not create chat session.");
        }

        setSessionId(currentSessionId);
      }

      const response = await aiService.sendMessage(currentSessionId, question);

      const result = response.data;

      if (!result?.message?.content || !Array.isArray(result.sources)) {
        throw new Error("Invalid AI response.");
      }

      const aiMessage: ChatMessage = {
        id: result.message.id || crypto.randomUUID(),
        sender: "ai",
        content: result.message.content,
        sources: result.sources,
      };

      setMessages((previous) => [...previous, aiMessage]);
    } catch (err) {
      console.error("AI Tutor request failed:", err);
      setError(
        "AI Tutor could not answer. Check your course enrollment and whether course material has been indexed.",
      );
      setInput(question);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="flex h-[min(720px,calc(100dvh-180px))] min-h-[480px] max-h-[760px] min-w-0 flex-col overflow-hidden rounded-xl">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-gradient-to-r from-primary/[0.08] to-transparent px-3.5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Bot className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight">
                AI Learning Tutor
              </h2>
              <Badge
                variant="secondary"
                className="gap-1 px-2 py-0 text-[10px] font-semibold text-primary"
              >
                <Sparkles className="h-3 w-3" />
                AI assistant
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Ask questions about this course
            </p>
          </div>
        </div>

        <Select
          value={mode}
          onValueChange={(value) =>
            void handleModeChange(value as ExplanationMode)
          }
          disabled={loading}
        >
          <SelectTrigger
            aria-label="Explanation difficulty"
            className="h-9 w-full text-xs sm:w-[170px]"
          >
            <SelectValue placeholder="Explanation level" />
          </SelectTrigger>
          <SelectContent>
            {modes.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label} explanation
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </header>

      {/* Messages */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-muted/20 p-3 sm:p-4">
        {messages.length === 0 && (
          <div className="flex min-h-full flex-col items-center justify-center px-4 py-8 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary">
              <GraduationCap className="h-8 w-8" />
            </div>
            <h3 className="text-base font-semibold tracking-tight">
              Your personal AI tutor
            </h3>
            <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">
              Ask anything about your course lectures. I'll explain concepts
              using your course materials and provide source references.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {[
                "Explain a concept",
                "Summarize a topic",
                "Help me understand",
              ].map((item) => (
                <Badge
                  key={item}
                  variant="outline"
                  className="bg-card px-3 py-1 text-xs font-normal text-muted-foreground"
                >
                  {item}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex items-end gap-2.5 ${
              message.sender === "user" ? "flex-row-reverse" : ""
            }`}
          >
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarFallback
                className={
                  message.sender === "ai"
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-foreground"
                }
              >
                {message.sender === "ai" ? (
                  <Bot className="h-4 w-4" />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </AvatarFallback>
            </Avatar>

            <div
              className={`max-w-[92%] sm:max-w-[88%] rounded-xl px-3.5 py-3 text-sm leading-6 shadow-sm ${
                message.sender === "user"
                  ? "rounded-br-sm bg-primary text-primary-foreground"
                  : "rounded-bl-sm border bg-card text-foreground"
              }`}
            >
              <p className="whitespace-pre-wrap break-words">
                {message.content}
              </p>

              {message.sources && message.sources.length > 0 && (
                <div className="mt-4 space-y-2 border-t pt-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold">
                    <BookOpen className="h-3.5 w-3.5 text-primary" />
                    Course sources
                  </p>

                  {message.sources.map((source, index) => (
                    <div
                      key={`${source.lecture_id}-${index}`}
                      className="rounded-lg border bg-muted/40 p-3 text-foreground"
                    >
                      <p className="text-xs font-semibold">
                        [{source.citation}] {source.lecture_title}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {source.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-end gap-2.5">
            <Avatar className="h-8 w-8 shrink-0">
              <AvatarFallback className="bg-primary/10 text-primary">
                <Bot className="h-4 w-4" />
              </AvatarFallback>
            </Avatar>
            <div className="rounded-2xl rounded-bl-sm border bg-card px-4 py-3 text-sm text-muted-foreground shadow-sm">
              <span className="inline-flex items-center gap-2">
                <span className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
                </span>
                AI Tutor is thinking...
              </span>
            </div>
          </div>
        )}

        {error && (
          <Alert variant="destructive" role="alert">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>

      {/* Composer */}
      <form onSubmit={handleSend} className="shrink-0 border-t bg-card p-3">
        <div className="flex items-end gap-2 rounded-xl border bg-background p-2 transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
          <Textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Ask your course-related question..."
            rows={2}
            maxLength={4000}
            disabled={loading}
            className="max-h-28 min-h-11 flex-1 resize-y border-0 bg-transparent px-2 py-2 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />

          <Button
            type="submit"
            size="icon"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="h-9 w-9 shrink-0 rounded-lg"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        <p className="mt-2 flex justify-between gap-3 px-1 text-[11px] text-muted-foreground">
          <span>Enter to send · Shift + Enter for a new line</span>
          <span>{input.length}/4000</span>
        </p>
      </form>
    </Card>
  );
}
