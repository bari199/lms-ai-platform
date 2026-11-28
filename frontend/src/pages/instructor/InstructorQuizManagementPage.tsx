import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import axios from "axios";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  CircleHelp,
  Clock3,
  FileQuestion,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

import api from "@/services/api";

type Module = {
  id: string;
  title: string;
  order_index: number;
};

type Quiz = {
  id: string;
  title: string;
  module_id: string;
  is_ai_generated: boolean;
  approval_status: "pending" | "approved" | "rejected";
  generated_from_lecture_id: string | null;
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

type QuizOption = {
  option_text: string;
  is_correct: boolean;
};

type QuizQuestion = {
  question_text: string;
  question_type: "mcq" | "multi_select" | "short_answer";
  order_index: number;
  options: QuizOption[];
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || fallback;
  }

  if (error instanceof Error) return error.message;

  return fallback;
}

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15";

const labelClass = "mb-2 block text-sm font-semibold";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";

function StatusBadge({ status }: { status: Quiz["approval_status"] }) {
  const styles = {
    pending:
      "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    approved:
      "border-green-500/20 bg-green-500/10 text-green-700 dark:text-green-400",
    rejected: "border-destructive/20 bg-destructive/10 text-destructive",
  };

  const icons = {
    pending: <Clock3 className="h-3.5 w-3.5" />,
    approved: <CheckCircle2 className="h-3.5 w-3.5" />,
    rejected: <XCircle className="h-3.5 w-3.5" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${styles[status]}`}
    >
      {icons[status]}
      {status}
    </span>
  );
}

export default function InstructorQuizManagementPage() {
  const { id: courseId } = useParams<{ id: string }>();

  const [modules, setModules] = useState<Module[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState("");
  const [title, setTitle] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [questionType, setQuestionType] =
    useState<QuizQuestion["question_type"]>("mcq");
  const [options, setOptions] = useState<QuizOption[]>([
    { option_text: "", is_correct: true },
    { option_text: "", is_correct: false },
  ]);

  const [deletingQuizId, setDeletingQuizId] = useState("");
  const [loadingModules, setLoadingModules] = useState(true);
  const [loadingQuizzes, setLoadingQuizzes] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingQuizId, setUpdatingQuizId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadModules = useCallback(async () => {
    if (!courseId) {
      setError("Course ID is missing.");
      setLoadingModules(false);
      return;
    }

    try {
      const response = await api.get<ApiResponse<{ modules?: Module[] }>>(
        `/courses/${courseId}/manage`,
      );

      if (!response.data?.success) {
        throw new Error("Failed to load course modules.");
      }

      const loadedModules = [...(response.data.data?.modules ?? [])].sort(
        (a, b) => a.order_index - b.order_index,
      );

      setModules(loadedModules);
      setSelectedModuleId((current) =>
        loadedModules.some((module) => module.id === current)
          ? current
          : (loadedModules[0]?.id ?? ""),
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load course modules."));
    } finally {
      setLoadingModules(false);
    }
  }, [courseId]);

  const loadQuizzes = useCallback(async () => {
    try {
      const response = await api.get<ApiResponse<Quiz[]>>(
        "/quizzes/instructor",
      );

      if (!response.data?.success) {
        throw new Error("Failed to load quizzes.");
      }

      setQuizzes(response.data.data ?? []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load quizzes."));
    } finally {
      setLoadingQuizzes(false);
    }
  }, []);

  useEffect(() => {
    void loadModules();
    void loadQuizzes();
  }, [loadModules, loadQuizzes]);

  function clearNotifications() {
    setError("");
    setMessage("");
  }

  function handleQuestionTypeChange(nextType: QuizQuestion["question_type"]) {
    setQuestionType(nextType);

    if (nextType !== "short_answer" && options.length < 2) {
      setOptions([
        { option_text: "", is_correct: true },
        { option_text: "", is_correct: false },
      ]);
    }

    clearNotifications();
  }

  function updateOption(
    index: number,
    field: "option_text" | "is_correct",
    value: string | boolean,
  ) {
    setOptions((current) =>
      current.map((option, optionIndex) => {
        if (optionIndex !== index) return option;

        if (field === "option_text") {
          return { ...option, option_text: value as string };
        }

        return { ...option, is_correct: value as boolean };
      }),
    );
  }

  function addOption() {
    setOptions((current) => [
      ...current,
      { option_text: "", is_correct: false },
    ]);
  }

  function removeOption(index: number) {
    setOptions((current) =>
      current.filter((_, optionIndex) => optionIndex !== index),
    );
  }

  async function handleCreateQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearNotifications();

    if (submitting) return;

    if (!selectedModuleId) {
      setError("Select a module before creating a quiz.");
      return;
    }

    const cleanTitle = title.trim();
    const cleanQuestion = questionText.trim();

    if (!cleanTitle || !cleanQuestion) {
      setError("Enter both a quiz title and a question.");
      return;
    }

    let questionOptions: QuizOption[] = [];

    if (questionType !== "short_answer") {
      questionOptions = options.map((option) => ({
        option_text: option.option_text.trim(),
        is_correct: option.is_correct,
      }));

      if (
        questionOptions.length < 2 ||
        questionOptions.some((option) => !option.option_text) ||
        new Set(questionOptions.map((option) => option.option_text)).size !==
          questionOptions.length ||
        !questionOptions.some((option) => option.is_correct)
      ) {
        setError(
          "Add at least two unique, non-empty options and mark a correct answer.",
        );
        return;
      }

      if (
        questionType === "mcq" &&
        questionOptions.filter((option) => option.is_correct).length !== 1
      ) {
        setError(
          "Multiple-choice questions must have exactly one correct option.",
        );
        return;
      }
    }

    setSubmitting(true);

    try {
      const response = await api.post<ApiResponse<Quiz>>("/quizzes/", {
        module_id: selectedModuleId,
        title: cleanTitle,
        questions: [
          {
            question_text: cleanQuestion,
            question_type: questionType,
            order_index: 1,
            options: questionOptions,
          },
        ],
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Quiz creation failed.");
      }

      setTitle("");
      setQuestionText("");
      setQuestionType("mcq");
      setOptions([
        { option_text: "", is_correct: true },
        { option_text: "", is_correct: false },
      ]);
      setMessage("Quiz created successfully.");

      await loadQuizzes();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create quiz."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApprovalChange(
    quizId: string,
    approvalStatus: "approved" | "rejected",
  ) {
    clearNotifications();
    setUpdatingQuizId(quizId);

    try {
      const response = await api.patch<ApiResponse<Quiz>>(
        `/quizzes/${quizId}/approval`,
        { approval_status: approvalStatus },
      );

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Quiz status update failed.");
      }

      setQuizzes((current) =>
        current.map((quiz) =>
          quiz.id === quizId
            ? { ...quiz, approval_status: approvalStatus }
            : quiz,
        ),
      );

      setMessage(`Quiz ${approvalStatus} successfully.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update quiz status."));
    } finally {
      setUpdatingQuizId("");
    }
  }

  async function handleDeleteQuiz(quizId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this quiz? This action cannot be undone.",
    );

    if (!confirmed) return;

    clearNotifications();
    setDeletingQuizId(quizId);

    try {
      const response = await api.delete<ApiResponse<null>>(
        `/quizzes/${quizId}`,
      );

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Quiz deletion failed.");
      }

      setQuizzes((current) => current.filter((quiz) => quiz.id !== quizId));

      setMessage("Quiz deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete quiz."));
    } finally {
      setDeletingQuizId("");
    }
  }

  const courseQuizzes = quizzes.filter((quiz) =>
    modules.some((module) => module.id === quiz.module_id),
  );

  const pendingCount = courseQuizzes.filter(
    (quiz) => quiz.approval_status === "pending",
  ).length;

  const approvedCount = courseQuizzes.filter(
    (quiz) => quiz.approval_status === "approved",
  ).length;

  const rejectedCount = courseQuizzes.filter(
    (quiz) => quiz.approval_status === "rejected",
  ).length;

  return (
    <main className="min-h-screen bg-muted/30 px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <Link
          to="/instructor/courses"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Courses
        </Link>

        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <FileQuestion className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Quiz Management
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Create quizzes, manage questions and review quiz approval status
              for your course.
            </p>
            {courseId && (
              <p className="mt-2 break-all text-xs text-muted-foreground">
                Course ID: {courseId}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm">
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="font-semibold">{modules.length}</span>
            <span className="text-muted-foreground">Modules</span>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-green-500/30 bg-green-500/5 p-4 text-sm text-green-700 dark:text-green-400"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{message}</p>
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Total Quizzes</p>
              <FileQuestion className="h-5 w-5 text-primary" />
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">
              {loadingQuizzes ? "—" : courseQuizzes.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Pending</p>
              <Clock3 className="h-5 w-5 text-amber-500" />
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">
              {loadingQuizzes ? "—" : pendingCount}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Approved</p>
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">
              {loadingQuizzes ? "—" : approvedCount}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Rejected</p>
              <XCircle className="h-5 w-5 text-destructive" />
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">
              {loadingQuizzes ? "—" : rejectedCount}
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="border-b px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Create a Manual Quiz</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add a question and configure its correct answer.
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {loadingModules ? (
              <div className="flex items-center gap-3 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading course modules...
              </div>
            ) : modules.length === 0 ? (
              <div className="rounded-xl border border-dashed px-5 py-10 text-center">
                <BookOpen className="mx-auto h-9 w-9 text-muted-foreground" />
                <h3 className="mt-3 font-semibold">No modules available</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Create a module in Course Content Manager first. You can
                  create quizzes after adding a module.
                </p>
                {courseId && (
                  <Link
                    to={`/instructor/courses/${courseId}/content`}
                    className={`${primaryButtonClass} mt-5`}
                  >
                    <BookOpen className="h-4 w-4" />
                    Open Course Content
                  </Link>
                )}
              </div>
            ) : (
              <form onSubmit={handleCreateQuiz} className="space-y-7">
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <label htmlFor="quiz-module" className={labelClass}>
                      Course Module
                    </label>
                    <select
                      id="quiz-module"
                      required
                      value={selectedModuleId}
                      onChange={(event) =>
                        setSelectedModuleId(event.target.value)
                      }
                      className={inputClass}
                    >
                      {modules.map((module) => (
                        <option key={module.id} value={module.id}>
                          {module.order_index}. {module.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="quiz-title" className={labelClass}>
                      Quiz Title
                    </label>
                    <input
                      id="quiz-title"
                      required
                      maxLength={200}
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      placeholder="e.g. Introduction to React"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="quiz-question" className={labelClass}>
                    <span className="inline-flex items-center gap-2">
                      <CircleHelp className="h-4 w-4 text-primary" />
                      Question 1
                    </span>
                  </label>
                  <textarea
                    id="quiz-question"
                    required
                    maxLength={5000}
                    rows={4}
                    value={questionText}
                    onChange={(event) => setQuestionText(event.target.value)}
                    placeholder="Write your question here..."
                    className={`${inputClass} resize-y`}
                  />
                  <p className="mt-2 text-right text-xs text-muted-foreground">
                    {questionText.length}/5000 characters
                  </p>
                </div>

                <div>
                  <label htmlFor="quiz-question-type" className={labelClass}>
                    Question Type
                  </label>
                  <select
                    id="quiz-question-type"
                    value={questionType}
                    onChange={(event) =>
                      handleQuestionTypeChange(
                        event.target.value as QuizQuestion["question_type"],
                      )
                    }
                    className={inputClass}
                  >
                    <option value="mcq">
                      Multiple Choice — One Correct Answer
                    </option>
                    <option value="multi_select">
                      Multi-select — Multiple Correct Answers
                    </option>
                    <option value="short_answer">Short Answer</option>
                  </select>
                </div>

                {questionType !== "short_answer" && (
                  <div className="rounded-2xl border bg-muted/20 p-4 sm:p-6">
                    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="font-bold">Answer Options</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {questionType === "mcq"
                            ? "Select exactly one correct answer."
                            : "Select one or more correct answers."}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">
                        {options.length} options
                      </span>
                    </div>

                    <div className="space-y-3">
                      {options.map((option, index) => (
                        <div
                          key={index}
                          className={`rounded-xl border p-3 transition sm:p-4 ${
                            option.is_correct
                              ? "border-green-500/40 bg-green-500/5"
                              : "border-border bg-card"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-bold">
                              {String.fromCharCode(65 + index)}
                            </div>

                            <div className="min-w-0 flex-1">
                              <label
                                htmlFor={`quiz-option-${index}`}
                                className="mb-2 block text-xs font-semibold text-muted-foreground"
                              >
                                OPTION {index + 1}
                              </label>
                              <input
                                id={`quiz-option-${index}`}
                                required
                                maxLength={1000}
                                value={option.option_text}
                                onChange={(event) =>
                                  updateOption(
                                    index,
                                    "option_text",
                                    event.target.value,
                                  )
                                }
                                placeholder={`Enter option ${index + 1}`}
                                className={inputClass}
                              />
                            </div>

                            <button
                              type="button"
                              disabled={options.length <= 2}
                              onClick={() => removeOption(index)}
                              aria-label={`Remove option ${index + 1}`}
                              className="mt-6 rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:invisible"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>

                          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                            <input
                              type={
                                questionType === "mcq" ? "radio" : "checkbox"
                              }
                              name="correct-option"
                              checked={option.is_correct}
                              onChange={() => {
                                if (questionType === "mcq") {
                                  setOptions((current) =>
                                    current.map((item, optionIndex) => ({
                                      ...item,
                                      is_correct: optionIndex === index,
                                    })),
                                  );
                                } else {
                                  updateOption(
                                    index,
                                    "is_correct",
                                    !option.is_correct,
                                  );
                                }
                              }}
                              className="h-4 w-4 accent-primary"
                            />
                            <span
                              className={
                                option.is_correct
                                  ? "text-green-700 dark:text-green-400"
                                  : "text-muted-foreground"
                              }
                            >
                              {option.is_correct
                                ? "Correct answer"
                                : "Mark as correct"}
                            </span>
                            {option.is_correct && (
                              <Check className="h-4 w-4 text-green-600" />
                            )}
                          </label>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={addOption}
                      className={`${secondaryButtonClass} mt-4 w-full border-dashed`}
                    >
                      <Plus className="h-4 w-4" />
                      Add Another Option
                    </button>
                  </div>
                )}

                {questionType === "short_answer" && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                    <div className="flex items-start gap-3">
                      <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <div>
                        <p className="text-sm font-semibold">
                          Short Answer Question
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          This question type does not require answer options.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setTitle("");
                      setQuestionText("");
                      setQuestionType("mcq");
                      setOptions([
                        { option_text: "", is_correct: true },
                        { option_text: "", is_correct: false },
                      ]);
                      clearNotifications();
                    }}
                    className={secondaryButtonClass}
                  >
                    <X className="h-4 w-4" />
                    Clear Form
                  </button>

                  <button
                    type="submit"
                    disabled={
                      submitting || loadingModules || modules.length === 0
                    }
                    className={primaryButtonClass}
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {submitting ? "Creating Quiz..." : "Create Quiz"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="border-b px-5 py-5 sm:px-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold">Existing Quizzes</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Review and manage quizzes belonging to this course.
                </p>
              </div>
              <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">
                {loadingQuizzes
                  ? "Loading..."
                  : `${courseQuizzes.length} quizzes`}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {loadingQuizzes || loadingModules ? (
              <div className="flex items-center justify-center gap-3 py-12 text-sm text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading quizzes...
              </div>
            ) : courseQuizzes.length === 0 ? (
              <div className="rounded-xl border border-dashed px-5 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <FileQuestion className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-semibold">No quizzes yet</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Create your first quiz using the form above.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {courseQuizzes.map((quiz) => {
                  const module = modules.find(
                    (item) => item.id === quiz.module_id,
                  );

                  return (
                    <article
                      key={quiz.id}
                      className="rounded-2xl border p-4 transition hover:border-primary/30 sm:p-5"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            {quiz.is_ai_generated ? (
                              <Sparkles className="h-5 w-5" />
                            ) : (
                              <FileQuestion className="h-5 w-5" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <h3 className="break-words font-bold">
                              {quiz.title}
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Module: {module?.title ?? "Unknown module"}
                            </p>
                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                              {quiz.is_ai_generated ? (
                                <>
                                  <Sparkles className="h-3.5 w-3.5" />
                                  AI generated
                                </>
                              ) : (
                                <>
                                  <FileQuestion className="h-3.5 w-3.5" />
                                  Manual quiz
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <StatusBadge status={quiz.approval_status} />
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
                        {quiz.approval_status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={updatingQuizId === quiz.id}
                              onClick={() =>
                                void handleApprovalChange(quiz.id, "approved")
                              }
                              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
                            >
                              {updatingQuizId === quiz.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                              Approve
                            </button>

                            <button
                              type="button"
                              disabled={updatingQuizId === quiz.id}
                              onClick={() =>
                                void handleApprovalChange(quiz.id, "rejected")
                              }
                              className="inline-flex items-center gap-2 rounded-xl border border-destructive/30 px-4 py-2.5 text-sm font-semibold text-destructive transition hover:bg-destructive/5 disabled:opacity-50"
                            >
                              <X className="h-4 w-4" />
                              Reject
                            </button>
                          </>
                        )}

                        {quiz.approval_status !== "pending" && (
                          <button
                            type="button"
                            disabled={updatingQuizId === quiz.id}
                            onClick={() =>
                              void handleApprovalChange(
                                quiz.id,
                                quiz.approval_status === "approved"
                                  ? "rejected"
                                  : "approved",
                              )
                            }
                            className={secondaryButtonClass}
                          >
                            {updatingQuizId === quiz.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" />
                            )}
                            Change to{" "}
                            {quiz.approval_status === "approved"
                              ? "Rejected"
                              : "Approved"}
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={
                            deletingQuizId === quiz.id ||
                            updatingQuizId === quiz.id
                          }
                          onClick={() => void handleDeleteQuiz(quiz.id)}
                          className="inline-flex items-center gap-2 rounded-xl border border-destructive/30 px-4 py-2.5 text-sm font-semibold text-destructive transition hover:bg-destructive/5 disabled:opacity-50"
                        >
                          {deletingQuizId === quiz.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                          {deletingQuizId === quiz.id
                            ? "Deleting..."
                            : "Delete Quiz"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
