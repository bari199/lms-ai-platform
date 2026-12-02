import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Flag,
  RefreshCw,
  MessageSquare,
  CalendarDays,
  User,
} from "lucide-react";
import api from "@/services/api";

interface FlaggedDiscussion {
  id: string;
  course_id: string;
  author_id: string;
  author_name: string;
  author_email: string;
  parent_id: string | null;
  title: string | null;
  content: string;
  is_pinned: boolean;
  is_flagged: boolean;
  created_at: string;
  updated_at: string;
}

export default function AdminModerationPage() {
  const [discussions, setDiscussions] = useState<FlaggedDiscussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDiscussions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/moderation/flagged-posts");

      if (!Array.isArray(response.data?.data)) {
        throw new Error("Unexpected moderation response.");
      }

      setDiscussions(response.data.data);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Failed to load flagged discussions."
          : "Failed to load flagged discussions.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDiscussions();
  }, [loadDiscussions]);

  return (
    <section className="w-full min-w-0 space-y-4 sm:space-y-6">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Flag className="text-red-500" size={22} />
            <h1 className="text-lg font-bold tracking-tight sm:text-2xl">
              Discussion Moderation
            </h1>
          </div>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Review flagged discussions across the platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDiscussions()}
          disabled={loading}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium sm:w-auto sm:px-4 sm:text-sm transition hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-2">
        <div className="min-w-0 rounded-xl border bg-card p-3 shadow-sm sm:p-5">
          <p className="text-sm text-muted-foreground">Flagged discussions</p>
          <p className="mt-1 text-2xl font-bold tabular-nums sm:mt-2 sm:text-3xl">
            {loading ? "—" : discussions.length}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border bg-card p-3 shadow-sm sm:p-5">
          <p className="text-sm text-muted-foreground">Moderation status</p>
          <p className="mt-1 break-words text-sm font-semibold sm:mt-2 sm:text-lg">
            {loading ? "Loading..." : "Review required"}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadDiscussions()}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border bg-card p-6 text-center text-xs sm:p-10 sm:text-sm text-muted-foreground">
          Loading flagged discussions...
        </div>
      ) : !error && discussions.length === 0 ? (
        <div className="rounded-xl border bg-card px-4 py-10 text-center sm:px-5 sm:py-14">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-muted">
            <MessageSquare size={24} className="text-muted-foreground" />
          </div>
          <h2 className="mt-4 font-semibold">No flagged discussions</h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            There are currently no discussions requiring moderation.
          </p>
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-3 2xl:grid-cols-2">
          {discussions.map((discussion) => (
            <article
              key={discussion.id}
              className="min-w-0 rounded-xl border bg-card p-3 shadow-sm sm:p-5"
            >
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">
                    Flagged
                  </span>

                  {discussion.is_pinned && (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                      Pinned
                    </span>
                  )}

                  {discussion.parent_id && (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                      Reply
                    </span>
                  )}
                </div>

                <span className="text-xs text-muted-foreground">
                  ID: {discussion.id.slice(0, 8)}
                </span>
              </div>

              <h2 className="mt-3 break-words text-sm font-semibold sm:mt-4 sm:text-base">
                {discussion.title || "Discussion reply"}
              </h2>

              <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 sm:text-sm sm:leading-6 text-muted-foreground">
                {discussion.content}
              </p>

              <div className="mt-4 flex min-w-0 flex-col gap-2 border-t pt-3 text-[11px] text-muted-foreground sm:mt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:pt-4 sm:text-xs">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <User size={14} />
                  <span className="font-medium text-foreground">
                    {discussion.author_name}
                  </span>
                  <span>{discussion.author_email}</span>
                </div>

                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <CalendarDays size={14} />
                  <span>
                    {new Date(discussion.created_at).toLocaleString()}
                  </span>
                </div>
              </div>

              <p className="mt-2 break-all text-[10px] text-muted-foreground sm:mt-3 sm:text-[11px]">
                Course ID: {discussion.course_id}
              </p>
            </article>
          ))}
        </div>
      )}

      {!loading && !error && discussions.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Total flagged discussions: {discussions.length}
        </p>
      )}
    </section>
  );
}
