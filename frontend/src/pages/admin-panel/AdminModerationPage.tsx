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
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Flag className="text-red-500" size={22} />
            <h1 className="text-2xl font-bold">Discussion Moderation</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Review flagged discussions across the platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDiscussions()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Flagged discussions</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">
            {loading ? "—" : discussions.length}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Moderation status</p>
          <p className="mt-2 text-lg font-semibold">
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
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
          Loading flagged discussions...
        </div>
      ) : !error && discussions.length === 0 ? (
        <div className="rounded-xl border bg-card px-5 py-14 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-muted">
            <MessageSquare size={24} className="text-muted-foreground" />
          </div>
          <h2 className="mt-4 font-semibold">No flagged discussions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            There are currently no discussions requiring moderation.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {discussions.map((discussion) => (
            <article
              key={discussion.id}
              className="rounded-xl border bg-card p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-2">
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

              <h2 className="mt-4 text-base font-semibold">
                {discussion.title || "Discussion reply"}
              </h2>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
                {discussion.content}
              </p>

              <div className="mt-5 flex flex-col gap-3 border-t pt-4 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <User size={14} />
                  <span className="font-medium text-foreground">
                    {discussion.author_name}
                  </span>
                  <span>{discussion.author_email}</span>
                </div>

                <div className="flex items-center gap-2">
                  <CalendarDays size={14} />
                  <span>
                    {new Date(discussion.created_at).toLocaleString()}
                  </span>
                </div>
              </div>

              <p className="mt-3 break-all text-[11px] text-muted-foreground">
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
