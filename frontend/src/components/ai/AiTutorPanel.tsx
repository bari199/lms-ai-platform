import { useState } from "react";
import {
  Bot,
  BookOpen,
  GraduationCap,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import {
  aiService,
  type ExplanationMode,
  type AiSource,
} from "@/services/ai.service";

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
    <section className="flex h-[680px] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-gradient-to-r from-primary/[0.08] to-transparent px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-primary p-2.5 text-primary-foreground shadow-sm shadow-primary/20">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-bold tracking-tight">AI Learning Tutor</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                <Sparkles className="h-3 w-3" />
                AI assistant
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Ask questions about this course
            </p>
          </div>
        </div>

        <label className="flex items-center gap-2">
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
            Explanation level
          </span>
          <select
            value={mode}
            onChange={(event) =>
              void handleModeChange(event.target.value as ExplanationMode)
            }
            disabled={loading}
            aria-label="Explanation difficulty"
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {modes.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label} explanation
              </option>
            ))}
          </select>
        </label>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto bg-muted/[0.16] p-4 sm:p-5">
        {messages.length === 0 && (
          <div className="flex min-h-full flex-col items-center justify-center px-4 py-8 text-center">
            <div className="mb-5 rounded-3xl border border-primary/15 bg-primary/10 p-5 text-primary">
              <GraduationCap className="h-9 w-9" />
            </div>
            <h3 className="text-lg font-bold tracking-tight">
              Your personal AI tutor
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
              Ask anything about your course lectures. I'll explain concepts
              using your course materials and provide source references.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {[
                "Explain a concept",
                "Summarize a topic",
                "Help me understand",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex items-end gap-2.5 sm:gap-3 ${
              message.sender === "user" ? "flex-row-reverse" : ""
            }`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                message.sender === "ai"
                  ? "bg-primary/10 text-primary"
                  : "bg-muted-foreground/15 text-foreground"
              }`}
            >
              {message.sender === "ai" ? (
                <Bot className="h-4 w-4" />
              ) : (
                <User className="h-4 w-4" />
              )}
            </div>

            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm sm:max-w-[82%] ${
                message.sender === "user"
                  ? "rounded-br-md bg-primary text-primary-foreground"
                  : "rounded-bl-md border border-border bg-card text-foreground"
              }`}
            >
              <p className="whitespace-pre-wrap">{message.content}</p>

              {message.sources && message.sources.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-border/60 pt-3">
                  <p className="flex items-center gap-2 text-xs font-bold">
                    <BookOpen className="h-3.5 w-3.5" />
                    Course sources
                  </p>

                  {message.sources.map((source, index) => (
                    <div
                      key={`${source.lecture_id}-${index}`}
                      className="rounded-xl border border-border bg-muted/40 p-3 text-foreground"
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
          <div className="flex items-end gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground shadow-sm">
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
          <p
            role="alert"
            className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </div>

      <form
        onSubmit={handleSend}
        className="border-t border-border bg-card p-3 sm:p-4"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-2 transition focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
          <textarea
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
            className="max-h-32 min-h-12 flex-1 resize-y bg-transparent px-2 py-2 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary/90 focus:outline-none focus:ring-4 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 flex justify-between gap-3 px-1 text-[11px] text-muted-foreground">
          <span>Enter to send · Shift + Enter for a new line</span>
          <span>{input.length}/4000</span>
        </p>
      </form>
    </section>
  );
}
