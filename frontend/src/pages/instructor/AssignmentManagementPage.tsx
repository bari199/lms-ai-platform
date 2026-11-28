import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import axios from "axios";
import {
  ArrowLeft,
  ClipboardList,
  Clock3,
  FileText,
  GraduationCap,
  Loader2,
  Plus,
  Save,
  Trash2,
  Users,
  XCircle,
  CheckCircle2,
  CalendarDays,
  ClipboardCheck,
} from "lucide-react";

import api from "@/services/api";

type Assignment = {
  id: string;
  course_id: string;
  title: string;
  instructions: string | null;
  rubric: Record<string, unknown> | null;
  due_date: string | null;
};

type Submission = {
  id: string;
  assignment_id: string;
  user_id: string;
  file_url: string;
  submitted_at: string;
  grade: number | null;
  feedback: string | null;
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || fallback;
  }

  if (error instanceof Error) return error.message;
  return fallback;
}

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15";

const labelClass = "mb-2 block text-sm font-semibold";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50";

export default function AssignmentManagementPage() {
  const { id: courseId } = useParams<{ id: string }>();

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [rubricText, setRubricText] = useState('{\n  "criteria": []\n}');
  const [dueDate, setDueDate] = useState("");

  const [grades, setGrades] = useState<Record<string, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deletingAssignmentId, setDeletingAssignmentId] = useState("");

  async function loadAssignments() {
    if (!courseId) return;

    const response = await api.get<ApiResponse<Assignment[]>>(
      `/assignments/courses/${courseId}`,
    );

    if (!response.data.success) {
      throw new Error(response.data.message || "Failed to load assignments.");
    }

    const items = response.data.data ?? [];
    setAssignments(items);

    setSelectedAssignmentId((current) =>
      items.some((item) => item.id === current) ? current : "",
    );
  }

  async function handleDeleteAssignment(assignmentId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this assignment? This action cannot be undone.",
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setDeletingAssignmentId(assignmentId);

    try {
      const response = await api.delete<ApiResponse<null>>(
        `/assignments/${assignmentId}`,
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Assignment deletion failed.");
      }

      setAssignments((current) =>
        current.filter((item) => item.id !== assignmentId),
      );

      if (selectedAssignmentId === assignmentId) {
        setSelectedAssignmentId("");
        setSubmissions([]);
      }

      setMessage("Assignment deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete assignment."));
    } finally {
      setDeletingAssignmentId("");
    }
  }

  async function loadSubmissions(assignmentId: string) {
    setLoadingSubmissions(true);
    setError("");
    setSubmissions([]);

    try {
      const response = await api.get<ApiResponse<Submission[]>>(
        `/assignments/${assignmentId}/submissions`,
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to load submissions.");
      }

      const items = response.data.data ?? [];
      setSubmissions(items);

      setGrades(
        Object.fromEntries(
          items.map((item) => [
            item.id,
            item.grade == null ? "" : String(item.grade),
          ]),
        ),
      );

      setFeedbacks(
        Object.fromEntries(items.map((item) => [item.id, item.feedback ?? ""])),
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load submissions."));
    } finally {
      setLoadingSubmissions(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        await loadAssignments();
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Failed to load assignments."));
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  useEffect(() => {
    if (selectedAssignmentId) {
      void loadSubmissions(selectedAssignmentId);
    } else {
      setSubmissions([]);
    }
  }, [selectedAssignmentId]);

  async function handleCreateAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courseId || loading) return;

    setError("");
    setMessage("");

    let rubric: Record<string, unknown>;

    try {
      const parsed: unknown = JSON.parse(rubricText);

      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        throw new Error("Rubric must be a JSON object.");
      }

      rubric = parsed as Record<string, unknown>;
    } catch {
      setError("Enter a valid JSON object for the rubric.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post<ApiResponse<Assignment>>(
        `/assignments/courses/${courseId}`,
        {
          title: title.trim(),
          instructions: instructions.trim(),
          rubric,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
        },
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Assignment creation failed.");
      }

      setTitle("");
      setInstructions("");
      setRubricText('{\n  "criteria": []\n}');
      setDueDate("");

      await loadAssignments();

      setMessage("Assignment created successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create assignment."));
    } finally {
      setLoading(false);
    }
  }

  async function handleGradeSubmission(
    event: FormEvent<HTMLFormElement>,
    submission: Submission,
  ) {
    event.preventDefault();
    if (loading) return;

    const grade = Number(grades[submission.id]);

    if (
      grades[submission.id]?.trim() === "" ||
      !Number.isFinite(grade) ||
      grade < 0 ||
      grade > 100
    ) {
      setError("Enter a grade between 0 and 100.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await api.patch<ApiResponse<Submission>>(
        `/assignments/submissions/${submission.id}/grade`,
        {
          grade,
          feedback: feedbacks[submission.id] ?? "",
        },
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Grading failed.");
      }

      setMessage("Grade and feedback saved successfully.");

      if (selectedAssignmentId) {
        await loadSubmissions(selectedAssignmentId);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save grade."));
    } finally {
      setLoading(false);
    }
  }

  if (!courseId) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center p-6">
        <p className="text-muted-foreground">Course ID is missing.</p>
      </main>
    );
  }

  const gradedCount = submissions.filter(
    (submission) => submission.grade !== null,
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
              <ClipboardList className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Assignment Management
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Create assignments, review student submissions, and provide grades
              and feedback.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm">
            <ClipboardCheck className="h-4 w-4 text-primary" />
            <span className="font-semibold">{assignments.length}</span>
            <span className="text-muted-foreground">Assignments</span>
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

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Total Assignments</p>
              <ClipboardList className="h-5 w-5 text-primary" />
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">
              {assignments.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Selected Assignment Submissions
              </p>
              <Users className="h-5 w-5 text-primary" />
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">
              {selectedAssignmentId ? submissions.length : "—"}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Graded Submissions
              </p>
              <GraduationCap className="h-5 w-5 text-primary" />
            </div>
            <p className="mt-3 text-3xl font-bold tabular-nums">
              {selectedAssignmentId ? gradedCount : "—"}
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
                <h2 className="text-xl font-bold">Create Assignment</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Set instructions, evaluation criteria, and deadline.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleCreateAssignment}
            className="space-y-6 p-5 sm:p-7"
          >
            <div>
              <label htmlFor="assignment-title" className={labelClass}>
                Assignment Title
              </label>
              <input
                id="assignment-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                maxLength={200}
                className={inputClass}
                placeholder="e.g. Build a REST API"
              />
            </div>

            <div>
              <label htmlFor="assignment-instructions" className={labelClass}>
                Instructions
              </label>
              <textarea
                id="assignment-instructions"
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                rows={4}
                className={`${inputClass} resize-y`}
                placeholder="Describe the assignment requirements..."
              />
            </div>

            <div>
              <label htmlFor="assignment-rubric" className={labelClass}>
                Evaluation Rubric (JSON)
              </label>
              <textarea
                id="assignment-rubric"
                value={rubricText}
                onChange={(event) => setRubricText(event.target.value)}
                rows={6}
                required
                spellCheck={false}
                className={`${inputClass} resize-y font-mono text-sm`}
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Example:{" "}
                {'{ "criteria": [{ "name": "Correctness", "points": 100 }] }'}
              </p>
            </div>

            <div className="max-w-md">
              <label htmlFor="assignment-deadline" className={labelClass}>
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-primary" />
                  Deadline (Optional)
                </span>
              </label>
              <input
                id="assignment-deadline"
                type="datetime-local"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex justify-end border-t pt-5">
              <button
                type="submit"
                disabled={loading}
                className={primaryButtonClass}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {loading ? "Creating..." : "Create Assignment"}
              </button>
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="border-b px-5 py-5 sm:px-7">
            <h2 className="text-xl font-bold">Your Assignments</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Select an assignment to view its student submissions.
            </p>
          </div>

          <div className="p-5 sm:p-7">
            {assignments.length === 0 ? (
              <div className="rounded-xl border border-dashed px-5 py-12 text-center">
                <FileText className="mx-auto h-9 w-9 text-muted-foreground" />
                <h3 className="mt-3 font-semibold">No assignments yet</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Create your first assignment using the form above.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {assignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className={`flex flex-col justify-between gap-4 rounded-xl border p-4 transition sm:flex-row sm:items-center ${
                      selectedAssignmentId === assignment.id
                        ? "border-primary bg-primary/5"
                        : "hover:border-primary/30"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedAssignmentId(assignment.id)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <FileText className="h-5 w-5" />
                      </div>

                      <div className="min-w-0">
                        <span className="block break-words font-semibold">
                          {assignment.title}
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock3 className="h-3.5 w-3.5" />
                          {assignment.due_date
                            ? new Date(assignment.due_date).toLocaleString()
                            : "No deadline"}
                        </span>
                      </div>
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      {selectedAssignmentId === assignment.id && (
                        <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                          Selected
                        </span>
                      )}

                      <button
                        type="button"
                        disabled={
                          deletingAssignmentId === assignment.id || loading
                        }
                        onClick={() =>
                          void handleDeleteAssignment(assignment.id)
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-destructive/30 px-3 py-2 text-sm font-semibold text-destructive transition hover:bg-destructive/5 disabled:opacity-50"
                      >
                        {deletingAssignmentId === assignment.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        {deletingAssignmentId === assignment.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {selectedAssignmentId && (
          <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            <div className="border-b px-5 py-5 sm:px-7">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold">Student Submissions</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Review uploaded work and save grades with feedback.
                  </p>
                </div>
                <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">
                  {loadingSubmissions
                    ? "Loading..."
                    : `${submissions.length} submissions`}
                </span>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-7">
              {loadingSubmissions && (
                <div className="flex items-center justify-center gap-3 py-10 text-sm text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading submissions...
                </div>
              )}

              {!loadingSubmissions && submissions.length === 0 && (
                <div className="rounded-xl border border-dashed px-5 py-12 text-center">
                  <Users className="mx-auto h-9 w-9 text-muted-foreground" />
                  <h3 className="mt-3 font-semibold">No submissions yet</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Student submissions will appear here when received.
                  </p>
                </div>
              )}

              {submissions.map((submission) => (
                <article
                  key={submission.id}
                  className="rounded-2xl border p-4 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-start">
                    <div>
                      <h3 className="font-bold">Student Submission</h3>
                      <p className="mt-1 break-all text-xs text-muted-foreground">
                        Student ID: {submission.user_id}
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock3 className="h-3.5 w-3.5" />
                        Submitted:{" "}
                        {new Date(submission.submitted_at).toLocaleString()}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-xs font-semibold ${
                        submission.grade !== null
                          ? "bg-green-500/10 text-green-700 dark:text-green-400"
                          : "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                      }`}
                    >
                      {submission.grade !== null ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Clock3 className="h-3.5 w-3.5" />
                      )}
                      {submission.grade !== null ? "Graded" : "Pending Grade"}
                    </span>
                  </div>

                  <div className="my-4 rounded-xl bg-muted/40 p-4">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Stored File Key
                    </p>
                    <p className="break-all text-sm">{submission.file_url}</p>
                  </div>

                  <form
                    onSubmit={(event) =>
                      void handleGradeSubmission(event, submission)
                    }
                    className="space-y-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`grade-${submission.id}`}
                          className={labelClass}
                        >
                          Grade (0–100)
                        </label>
                        <input
                          id={`grade-${submission.id}`}
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          required
                          value={grades[submission.id] ?? ""}
                          onChange={(event) =>
                            setGrades((current) => ({
                              ...current,
                              [submission.id]: event.target.value,
                            }))
                          }
                          className={inputClass}
                          placeholder="Enter grade"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor={`feedback-${submission.id}`}
                        className={labelClass}
                      >
                        Feedback
                      </label>
                      <textarea
                        id={`feedback-${submission.id}`}
                        rows={3}
                        value={feedbacks[submission.id] ?? ""}
                        onChange={(event) =>
                          setFeedbacks((current) => ({
                            ...current,
                            [submission.id]: event.target.value,
                          }))
                        }
                        className={`${inputClass} resize-y`}
                        placeholder="Write feedback for the student..."
                      />
                    </div>

                    <div className="flex justify-end border-t pt-4">
                      <button
                        type="submit"
                        disabled={loading}
                        className={primaryButtonClass}
                      >
                        {loading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        {loading ? "Saving..." : "Save Grade & Feedback"}
                      </button>
                    </div>
                  </form>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
