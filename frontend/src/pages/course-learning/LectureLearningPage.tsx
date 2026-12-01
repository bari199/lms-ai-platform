import { useCallback, useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  Volume1,
  VolumeX,
  Lock,
  Unlock,
  Maximize,
} from "lucide-react";
import AiTutorPanel from "@/components/ai/AiTutorPanel";
import LectureSummary from "@/components/ai/LectureSummary";
import AdaptivePracticeQuiz from "@/components/ai/AdaptivePracticeQuiz";
import ModuleFlashcards from "@/components/ai/ModuleFlashcards";
import { Link, useParams } from "react-router";

import api from "@/services/api";

import { connectSocket } from "@/services/socket";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
interface Lecture {
  id: string;

  module_id: string;

  title: string;

  video_url: string | null;

  duration_seconds: number | null;

  order_index: number;

  resource_urls: string[] | null;
}

interface CourseModule {
  id: string;

  title: string;

  order_index: number;

  lectures: Lecture[];
}

interface Course {
  id: string;

  title: string;

  description: string | null;

  modules: CourseModule[];
}

interface Progress {
  watched_seconds: number;

  is_completed: boolean;
}

interface Note {
  id: string;

  timestamp_seconds: number;

  content: string;
}

interface Bookmark {
  id: string;

  timestamp_seconds: number;
}

interface Assignment {
  id: string;

  course_id: string;

  title: string;

  instructions: string | null;

  rubric: Record<string, unknown> | null;

  due_date: string | null;
}

interface AssignmentSubmission {
  id: string;

  assignment_id: string;

  file_url: string;

  submitted_at: string;

  grade: number | null;

  feedback: string | null;

  assignment_title: string;

  due_date: string | null;
}

interface Discussion {
  id: string;

  course_id: string;

  author_id: string;

  author_name?: string;

  parent_id: string | null;

  title: string | null;

  content: string;

  is_pinned: boolean;

  created_at: string;

  updated_at: string;
}

interface Quiz {
  id: string;

  title: string;

  module_id: string;

  is_ai_generated: boolean;

  approval_status: string;
}

interface Announcement {
  id: string;
  course_id: string;
  instructor_id: string;
  title: string;
  message: string;
  created_at: string;
}

interface ApiResponse<T> {
  data?: T;

  course?: T;
}

function getResponseData<T>(response: { data?: ApiResponse<T> | T }): T | null {
  const body = response.data;

  if (!body || typeof body !== "object") {
    return null;
  }

  if ("data" in body && body.data !== undefined) {
    return body.data as T;
  }

  return body as T;
}

type LearningTab = "overview" | "qa" | "notes" | "announcements" | "tools";

type SidebarTab = "content" | "assistant";

export default function LectureLearningPage() {
  const { id: courseId } = useParams();

  const videoRef = useRef<HTMLVideoElement>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);

  const lastSavedSecondRef = useRef(-1);
  const [playerTime, setPlayerTime] = useState(0);
  const [playerDuration, setPlayerDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [controlsLocked, setControlsLocked] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const controlsHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const [course, setCourse] = useState<Course | null>(null);
  const [activeLearningTab, setActiveLearningTab] =
    useState<LearningTab>("overview");
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("content");

  const [activeLecture, setActiveLecture] = useState<Lecture | null>(null);

  const [progress, setProgress] = useState<Progress | null>(null);

  const [notes, setNotes] = useState<Note[]>([]);

  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  const [noteContent, setNoteContent] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [assignmentFiles, setAssignmentFiles] = useState<
    Record<string, File | null>
  >({});

  const [submittingAssignmentId, setSubmittingAssignmentId] = useState<
    string | null
  >(null);

  const [assignmentMessages, setAssignmentMessages] = useState<
    Record<string, string>
  >({});

  const [assignmentResults, setAssignmentResults] = useState<
    AssignmentSubmission[]
  >([]);

  const [discussions, setDiscussions] = useState<Discussion[]>([]);

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);
  const [announcementsError, setAnnouncementsError] = useState("");

  const [discussionTitle, setDiscussionTitle] = useState("");

  const [discussionContent, setDiscussionContent] = useState("");

  const [discussionLoading, setDiscussionLoading] = useState(false);

  const [discussionMessage, setDiscussionMessage] = useState("");

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);

  const currentUser = useSelector((state: RootState) => state.auth.user);

  const isInstructor = currentUser?.roles.includes("instructor") ?? false;

  const [deletingDiscussionId, setDeletingDiscussionId] = useState<
    string | null
  >(null);

  const loadLectureData = useCallback(async (lecture: Lecture) => {
    setActiveLecture(lecture);

    setProgress(null);

    setNotes([]);

    setBookmarks([]);

    setNoteContent("");

    setError("");

    setMessage("");

    lastSavedSecondRef.current = -1;

    try {
      const [progressResponse, notesResponse, bookmarksResponse] =
        await Promise.all([
          api.get(`/lectures/${lecture.id}/progress`),

          api.get(`/lectures/${lecture.id}/notes`),

          api.get(`/lectures/${lecture.id}/bookmarks`),
        ]);

      const progressData = getResponseData<Progress>(progressResponse);

      const notesData = getResponseData<Note[]>(notesResponse);

      const bookmarksData = getResponseData<Bookmark[]>(bookmarksResponse);

      setProgress(
        progressData && typeof progressData.watched_seconds === "number"
          ? progressData
          : null,
      );

      setNotes(
        Array.isArray(notesData)
          ? [...notesData].sort(
              (a, b) => a.timestamp_seconds - b.timestamp_seconds,
            )
          : [],
      );

      setBookmarks(
        Array.isArray(bookmarksData)
          ? [...bookmarksData].sort(
              (a, b) => a.timestamp_seconds - b.timestamp_seconds,
            )
          : [],
      );
    } catch (err) {
      console.error("Failed to load lecture data:", err);

      setError("Could not load saved progress, notes, or bookmarks.");
    }
  }, []);

  // Load the course discussion list when the course changes.
  useEffect(() => {
    if (!courseId) return;

    let cancelled = false;

    const loadDiscussions = async () => {
      setDiscussionLoading(true);
      setDiscussionMessage("");

      try {
        const response = await api.get(`/discussions/courses/${courseId}`);
        const data = getResponseData<Discussion[]>(response);

        if (!cancelled) {
          setDiscussions(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Failed to load discussions:", err);
        if (!cancelled) {
          setDiscussionMessage("Could not load discussions.");
        }
      } finally {
        if (!cancelled) {
          setDiscussionLoading(false);
        }
      }
    };

    void loadDiscussions();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  // Connect to the course room and listen for real-time discussion changes.
  useEffect(() => {
    if (!courseId) return;

    let active = true;

    try {
      const socket = connectSocket();

      const refreshDiscussions = async () => {
        try {
          const response = await api.get(`/discussions/courses/${courseId}`);
          const data = getResponseData<Discussion[]>(response);

          if (active) {
            setDiscussions(Array.isArray(data) ? data : []);
          }
        } catch (err) {
          console.error("Failed to refresh discussions:", err);
        }
      };

      const handleDiscussionChange = (discussion: Discussion) => {
        if (discussion?.course_id === courseId) {
          void refreshDiscussions();
        }
      };

      const handleDiscussionDelete = (data: { id: string }) => {
        if (!data?.id) return;

        setDiscussions((previous) =>
          previous.filter((discussion) => discussion.id !== data.id),
        );
        void refreshDiscussions();
      };

      const joinRoom = () => {
        if (!active) return;

        socket.emit(
          "discussion:join",
          courseId,
          (result: { success: boolean; message?: string }) => {
            if (!result.success) {
              console.error("Discussion room join failed:", result.message);
            }
          },
        );
      };

      // Register listeners before joining, so no event is missed.
      socket.on("discussion:created", handleDiscussionChange);
      socket.on("discussion:replied", handleDiscussionChange);
      socket.on("discussion:updated", handleDiscussionChange);
      socket.on("discussion:pinned", handleDiscussionChange);
      socket.on("discussion:deleted", handleDiscussionDelete);
      socket.on("connect", joinRoom);

      if (socket.connected) {
        joinRoom();
      }

      return () => {
        active = false;
        socket.off("connect", joinRoom);
        socket.off("discussion:created", handleDiscussionChange);
        socket.off("discussion:replied", handleDiscussionChange);
        socket.off("discussion:updated", handleDiscussionChange);
        socket.off("discussion:pinned", handleDiscussionChange);
        socket.off("discussion:deleted", handleDiscussionDelete);

        if (socket.connected) {
          socket.emit("discussion:leave", courseId);
        }
      };
    } catch (err) {
      console.error("Discussion socket connection failed:", err);
      return () => {
        active = false;
      };
    }
  }, [courseId]);

  useEffect(() => {
    let cancelled = false;

    async function loadCourse() {
      setLoading(true);

      setError("");

      setMessage("");

      try {
        if (!courseId) {
          throw new Error("Course ID is missing.");
        }

        const response = await api.get(`/courses/${courseId}`);

        const responseBody = response.data;

        const courseData = (responseBody?.data ??
          responseBody?.course ??
          responseBody) as Course;

        if (!courseData || !Array.isArray(courseData.modules)) {
          throw new Error("Unexpected course response.");
        }

        const normalizedCourse: Course = {
          ...courseData,

          modules: courseData.modules.map((module) => ({
            ...module,

            lectures: Array.isArray(module.lectures) ? module.lectures : [],
          })),
        };

        // Load assignments and quizzes independently

        try {
          const response = await api.get("/assignments");

          const assignmentData = getResponseData<Assignment[]>(response);

          if (!cancelled) {
            setAssignments(
              Array.isArray(assignmentData)
                ? assignmentData.filter(
                    (assignment) => assignment.course_id === courseId,
                  )
                : [],
            );
          }
        } catch (err) {
          console.error("Failed to load assignments:", err);
        }

        try {
          const response = await api.get("/assignments/results/me");

          const results = getResponseData<AssignmentSubmission[]>(response);

          if (!cancelled) {
            setAssignmentResults(Array.isArray(results) ? results : []);
          }
        } catch (err) {
          console.error("Failed to load assignment results:", err);
        }

        try {
          const response = await api.get(`/quizzes/courses/${courseId}`);

          const quizData = getResponseData<Quiz[]>(response);

          if (!cancelled) {
            setQuizzes(Array.isArray(quizData) ? quizData : []);
          }
        } catch (err) {
          console.error("Failed to load quizzes:", err);
        }

        if (cancelled) return;

        setCourse(normalizedCourse);

        const firstLecture = normalizedCourse.modules

          .flatMap((module) => module.lectures)

          .find((lecture) => Boolean(lecture.video_url));

        if (firstLecture) {
          await loadLectureData(firstLecture);
        } else {
          setActiveLecture(null);

          setMessage("This course does not have a video lecture yet.");
        }
      } catch (err) {
        console.error("Failed to load course:", err);

        if (!cancelled) {
          setError("Could not load this course.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCourse();

    return () => {
      cancelled = true;
    };
  }, [courseId, loadLectureData]);

  useEffect(() => {
    if (!courseId) {
      setAnnouncementsLoading(false);
      return;
    }

    let cancelled = false;

    async function loadAnnouncements() {
      setAnnouncementsLoading(true);
      setAnnouncementsError("");

      try {
        const response = await api.get(`/courses/${courseId}/announcements`);

        const data = getResponseData<Announcement[]>(response);

        if (!cancelled) {
          setAnnouncements(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Failed to load announcements:", error);

        if (!cancelled) {
          setAnnouncementsError("Could not load course announcements.");
        }
      } finally {
        if (!cancelled) {
          setAnnouncementsLoading(false);
        }
      }
    }

    void loadAnnouncements();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const deleteDiscussion = async (discussionId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this discussion? Its replies will also be deleted.",
    );

    if (!confirmed) return;

    try {
      setDeletingDiscussionId(discussionId);
      setDiscussionMessage("");

      await api.delete(`/discussions/${discussionId}`);

      // Reload discussions to reflect the deletion of the discussion
      // and all its replies.
      const response = await api.get(`/discussions/courses/${courseId}`);
      const data = getResponseData<Discussion[]>(response);

      setDiscussions(Array.isArray(data) ? data : []);
      setDiscussionMessage("Discussion deleted successfully.");
    } catch (error) {
      console.error("Failed to delete discussion:", error);
      setDiscussionMessage("Could not delete discussion. Please try again.");
    } finally {
      setDeletingDiscussionId(null);
    }
  };

  async function saveProgress(watchedSeconds: number, completed: boolean) {
    if (!activeLecture) return;

    const safeSeconds = Math.max(0, Math.floor(watchedSeconds));

    try {
      await api.post(`/lectures/${activeLecture.id}/progress`, {
        watched_seconds: safeSeconds,

        is_completed: completed,
      });

      setProgress((current) => ({
        watched_seconds: Math.max(current?.watched_seconds ?? 0, safeSeconds),

        is_completed: completed || Boolean(current?.is_completed),
      }));

      setError("");
    } catch (err) {
      console.error("Failed to save lecture progress:", err);

      setError("Could not save lecture progress.");
    }
  }

  async function addNote() {
    if (!activeLecture || !noteContent.trim()) return;

    const timestamp = Math.floor(videoRef.current?.currentTime ?? 0);

    setSaving(true);

    setError("");

    setMessage("");

    try {
      const response = await api.post(`/lectures/${activeLecture.id}/notes`, {
        timestamp_seconds: timestamp,

        content: noteContent.trim(),
      });

      const note = getResponseData<Note>(response);

      if (note) {
        setNotes((current) =>
          [...current, note].sort(
            (a, b) => a.timestamp_seconds - b.timestamp_seconds,
          ),
        );
      } else {
        const notesResponse = await api.get(
          `/lectures/${activeLecture.id}/notes`,
        );

        const notesData = getResponseData<Note[]>(notesResponse);

        if (Array.isArray(notesData)) {
          setNotes(
            [...notesData].sort(
              (a, b) => a.timestamp_seconds - b.timestamp_seconds,
            ),
          );
        }
      }

      setNoteContent("");

      setMessage("Note saved.");
    } catch (err) {
      console.error("Failed to save note:", err);

      setError("Could not save your note.");
    } finally {
      setSaving(false);
    }
  }

  async function addBookmark() {
    if (!activeLecture) return;

    const timestamp = Math.floor(videoRef.current?.currentTime ?? 0);

    setError("");

    setMessage("");

    try {
      const response = await api.post(
        `/lectures/${activeLecture.id}/bookmarks`,

        { timestamp_seconds: timestamp },
      );

      const bookmark = getResponseData<Bookmark>(response);

      if (bookmark) {
        setBookmarks((current) =>
          [...current, bookmark].sort(
            (a, b) => a.timestamp_seconds - b.timestamp_seconds,
          ),
        );
      } else {
        const bookmarksResponse = await api.get(
          `/lectures/${activeLecture.id}/bookmarks`,
        );

        const bookmarksData = getResponseData<Bookmark[]>(bookmarksResponse);

        if (Array.isArray(bookmarksData)) {
          setBookmarks(
            [...bookmarksData].sort(
              (a, b) => a.timestamp_seconds - b.timestamp_seconds,
            ),
          );
        }
      }

      setMessage("Bookmark saved.");
    } catch (err) {
      console.error("Failed to save bookmark:", err);

      setError("Could not save bookmark.");
    }
  }

  async function downloadResource(lectureId: string, resourceKey: string) {
    if (downloadingKey) return;

    setDownloadingKey(resourceKey);

    setError("");

    setMessage("");

    try {
      const response = await api.get(
        `/courses/lectures/${lectureId}/resources/download`,

        {
          params: { key: resourceKey },
        },
      );

      const downloadUrl = getResponseData<{ url: string }>(response)?.url;

      if (typeof downloadUrl !== "string" || !downloadUrl.trim()) {
        throw new Error("Download URL was not returned.");
      }

      const link = document.createElement("a");

      link.href = downloadUrl;

      link.target = "_blank";

      link.rel = "noopener noreferrer";

      link.click();

      setMessage("Your resource download link is ready.");
    } catch (err) {
      console.error("Resource download failed:", err);

      setError("Could not download this resource. Please try again.");
    } finally {
      setDownloadingKey(null);
    }
  }

  async function createDiscussion() {
    if (!courseId || !discussionTitle.trim() || !discussionContent.trim()) {
      setDiscussionMessage("Please enter a title and message.");
      return;
    }

    setDiscussionLoading(true);
    setDiscussionMessage("");

    try {
      await api.post("/discussions", {
        courseId,
        title: discussionTitle.trim(),
        content: discussionContent.trim(),
      });

      setDiscussionTitle("");
      setDiscussionContent("");
      setDiscussionMessage("Discussion posted successfully!");

      const response = await api.get(`/discussions/courses/${courseId}`);
      const data = getResponseData<Discussion[]>(response);
      setDiscussions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to create discussion:", err);
      setDiscussionMessage("Could not post discussion. Please try again.");
    } finally {
      setDiscussionLoading(false);
    }
  }

  async function submitAssignment(assignmentId: string) {
    const file = assignmentFiles[assignmentId];

    const resultsResponse = await api.get("/assignments/results/me");

    const results = getResponseData<AssignmentSubmission[]>(resultsResponse);

    setAssignmentResults(Array.isArray(results) ? results : []);

    if (!file) {
      setAssignmentMessages((current) => ({
        ...current,

        [assignmentId]: "Please select a file first.",
      }));

      return;
    }

    const allowedExtensions = [".pdf", ".zip", ".js", ".ts", ".py", ".txt"];

    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setAssignmentMessages((current) => ({
        ...current,

        [assignmentId]: "File type not supported.",
      }));

      return;
    }

    const formData = new FormData();

    formData.append("file", file);

    setSubmittingAssignmentId(assignmentId);

    setAssignmentMessages((current) => ({
      ...current,

      [assignmentId]: "",
    }));

    try {
      await api.post(`/assignments/${assignmentId}/submit`, formData);

      setAssignmentMessages((current) => ({
        ...current,

        [assignmentId]: "Assignment submitted successfully!",
      }));

      setAssignmentFiles((current) => ({
        ...current,

        [assignmentId]: null,
      }));
    } catch (err) {
      console.error("Assignment submission failed:", err);

      setAssignmentMessages((current) => ({
        ...current,

        [assignmentId]: "Could not submit assignment. Please try again.",
      }));
    } finally {
      setSubmittingAssignmentId(null);
    }
  }

  function formatTime(seconds: number) {
    const safeSeconds = Math.max(0, Math.floor(seconds));

    const hours = Math.floor(safeSeconds / 3600);

    const minutes = Math.floor((safeSeconds % 3600) / 60);

    const remainingSeconds = safeSeconds % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(
        remainingSeconds,
      ).padStart(2, "0")}`;
    }

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  }

  function seekTo(seconds: number) {
    const video = videoRef.current;

    if (video) {
      const nextTime = Math.min(
        Math.max(0, seconds),
        Number.isFinite(video.duration) ? video.duration : seconds,
      );
      video.currentTime = nextTime;
      setPlayerTime(nextTime);
    }
  }

  function clearControlsHideTimer() {
    if (controlsHideTimerRef.current) {
      clearTimeout(controlsHideTimerRef.current);
      controlsHideTimerRef.current = null;
    }
  }

  function revealPlayerControls() {
    setControlsVisible(true);
    clearControlsHideTimer();

    if (videoRef.current && !videoRef.current.paused && !controlsLocked) {
      controlsHideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
        controlsHideTimerRef.current = null;
      }, 2500);
    }
  }

  function handlePlayerMouseLeave() {
    clearControlsHideTimer();
    if (videoRef.current && !videoRef.current.paused && !controlsLocked) {
      setControlsVisible(false);
    }
  }

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      void video.play().catch((playError) => {
        console.error("Video playback could not start:", playError);
      });
    } else {
      video.pause();
    }
  }

  function changePlaybackRate(rate: number) {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = rate;
    setPlaybackRate(rate);
  }

  function changeVolume(nextVolume: number) {
    const video = videoRef.current;
    const safeVolume = Math.min(1, Math.max(0, nextVolume));
    setVolume(safeVolume);
    if (video) {
      video.volume = safeVolume;
      video.muted = safeVolume === 0;
      setIsMuted(video.muted);
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
    if (!video.muted && video.volume === 0) {
      video.volume = 0.5;
      setVolume(0.5);
    }
  }

  async function toggleFullscreen() {
    const player = playerContainerRef.current;
    if (!player) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await player.requestFullscreen();
      }
    } catch (fullscreenError) {
      console.error("Fullscreen is not available:", fullscreenError);
    }
  }

  useEffect(() => {
    return () => clearControlsHideTimer();
  }, []);

  useEffect(() => {
    function handlePlayerKeyboard(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      if (
        target?.isContentEditable ||
        tagName === "input" ||
        tagName === "textarea" ||
        tagName === "select"
      ) {
        return;
      }

      const video = videoRef.current;
      if (!video || !activeLecture?.video_url) return;

      if (event.code === "Space" || event.key.toLowerCase() === "k") {
        event.preventDefault();
        togglePlayback();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        seekTo(video.currentTime - 10);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        seekTo(video.currentTime + 10);
      } else if (event.key.toLowerCase() === "m") {
        event.preventDefault();
        toggleMute();
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        void toggleFullscreen();
      }
    }

    window.addEventListener("keydown", handlePlayerKeyboard);
    return () => window.removeEventListener("keydown", handlePlayerKeyboard);
  }, [activeLecture?.video_url]);

  if (loading) {
    return <main className="p-8">Loading course...</main>;
  }

  if (!course) {
    return (
      <main className="p-8">
        <p role="alert" className="mb-4 text-destructive">
          {error || "Course not found."}
        </p>

        <Link to="/my-courses" className="underline">
          Back to My Courses
        </Link>
      </main>
    );
  }

  const modules = course.modules ?? [];
  const totalLectures = modules.reduce(
    (total, module) => total + module.lectures.length,
    0,
  );
  const learningTabs: { id: LearningTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "qa", label: "Q&A" },
    { id: "notes", label: "Notes" },
    { id: "announcements", label: "Announcements" },
    { id: "tools", label: "Learning tools" },
  ];

  return (
    <main className="min-h-screen bg-muted/20 text-foreground">
      {/* Udemy-inspired course header */}
      <header className="border-b border-border/80 bg-card">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-5 lg:px-6">
          <div className="min-w-0">
            <Link
              to="/my-courses"
              className="text-xs text-muted-foreground transition hover:text-foreground"
            >
              ← My Courses
            </Link>
            <h1 className="mt-1 truncate text-base font-semibold sm:text-lg">
              {course.title}
            </h1>
            {course.description && (
              <p className="mt-1 line-clamp-1 max-w-3xl text-xs text-muted-foreground">
                {course.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {modules.length} sections · {totalLectures} lectures
            </span>
            <span className="rounded-md border px-3 py-1.5 text-xs">
              {progress?.is_completed ? "✓ Lecture completed" : "In progress"}
            </span>
          </div>
        </div>
      </header>

      {message && (
        <div
          role="status"
          className="mx-auto mt-3 max-w-[1680px] px-4 text-sm text-green-600 sm:px-6 lg:px-7"
        >
          {message}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mx-auto mt-3 max-w-[1680px] px-4 text-sm text-destructive sm:px-6 lg:px-7"
        >
          {error}
        </div>
      )}

      {/* Main learning area: player/content on left, course navigation on right */}
      <div className="mx-auto grid w-full max-w-[1680px] grid-cols-1 items-start gap-4 px-3 py-4 sm:gap-5 sm:px-5 lg:px-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,340px)]">
        <section className="min-w-0 overflow-hidden">
          {activeLecture ? (
            <>
              <div
                ref={playerContainerRef}
                className={`group/player relative w-full overflow-hidden rounded-xl border border-border/70 bg-[#070b14] shadow-xl ${
                  controlsVisible || !isPlaying
                    ? "cursor-default"
                    : "cursor-none"
                }`}
                onMouseMove={revealPlayerControls}
                onMouseLeave={handlePlayerMouseLeave}
                onTouchStart={revealPlayerControls}
              >
                {activeLecture.video_url ? (
                  <>
                    <video
                      ref={videoRef}
                      key={activeLecture.id}
                      id="course-lecture-video"
                      className="block aspect-video max-h-[min(68vh,760px)] w-full bg-black object-contain"
                      playsInline
                      preload="metadata"
                      src={activeLecture.video_url}
                      onLoadedMetadata={(event) => {
                        const video = event.currentTarget;
                        const savedSeconds = progress?.watched_seconds ?? 0;
                        setPlayerDuration(
                          Number.isFinite(video.duration) ? video.duration : 0,
                        );
                        setPlayerTime(video.currentTime || 0);
                        video.volume = volume;
                        video.playbackRate = playbackRate;

                        if (
                          savedSeconds > 0 &&
                          Number.isFinite(video.duration) &&
                          savedSeconds < video.duration
                        ) {
                          video.currentTime = savedSeconds;
                          setPlayerTime(savedSeconds);
                        }
                      }}
                      onDurationChange={(event) => {
                        const duration = event.currentTarget.duration;
                        setPlayerDuration(
                          Number.isFinite(duration) ? duration : 0,
                        );
                      }}
                      onTimeUpdate={(event) => {
                        const video = event.currentTarget;
                        setPlayerTime(video.currentTime);
                        const currentSecond = Math.floor(video.currentTime);

                        if (
                          currentSecond > 0 &&
                          currentSecond % 15 === 0 &&
                          currentSecond !== lastSavedSecondRef.current
                        ) {
                          lastSavedSecondRef.current = currentSecond;
                          void saveProgress(video.currentTime, false);
                        }
                      }}
                      onPlay={() => {
                        setIsPlaying(true);
                        revealPlayerControls();
                      }}
                      onPause={() => {
                        setIsPlaying(false);
                        clearControlsHideTimer();
                        setControlsVisible(true);
                      }}
                      onVolumeChange={(event) => {
                        setIsMuted(event.currentTarget.muted);
                        setVolume(event.currentTarget.volume);
                      }}
                      onRateChange={(event) =>
                        setPlaybackRate(event.currentTarget.playbackRate)
                      }
                      onEnded={(event) => {
                        setIsPlaying(false);
                        clearControlsHideTimer();
                        setControlsVisible(true);
                        void saveProgress(event.currentTarget.duration, true);
                      }}
                    />

                    {controlsLocked ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/10">
                        <button
                          type="button"
                          onClick={() => setControlsLocked(false)}
                          className="flex items-center gap-2 rounded-full border border-white/20 bg-black/75 px-4 py-3 text-sm font-semibold text-white shadow-lg backdrop-blur transition hover:bg-black"
                          aria-label="Unlock video controls"
                        >
                          <Unlock className="h-4 w-4" aria-hidden="true" />
                          Unlock controls
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={togglePlayback}
                          className="absolute inset-0 z-[1] cursor-pointer"
                          aria-label={isPlaying ? "Pause video" : "Play video"}
                          title="Play / Pause (Space)"
                        />

                        {/* Centered cinematic playback controls */}
                        <div
                          className={`pointer-events-none absolute inset-0 z-[3] flex items-center justify-center transition-opacity duration-300 ${
                            controlsVisible || !isPlaying
                              ? "opacity-100"
                              : "opacity-0"
                          }`}
                        >
                          <div
                            className={`pointer-events-auto flex items-center gap-5 transition-opacity sm:gap-8 ${
                              controlsVisible || !isPlaying
                                ? "opacity-100"
                                : "pointer-events-none opacity-0"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => seekTo(playerTime - 10)}
                              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white shadow-lg backdrop-blur-md transition hover:scale-110 hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-14 sm:w-14"
                              title="Rewind 10 seconds"
                              aria-label="Rewind 10 seconds"
                            >
                              <RotateCcw className="h-5 w-5 sm:h-6 sm:w-6" />
                              <span className="absolute mt-7 text-[9px] font-semibold sm:mt-8">
                                10
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={togglePlayback}
                              className="flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-xl backdrop-blur-md transition hover:scale-110 hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-[76px] sm:w-[76px]"
                              title={
                                isPlaying ? "Pause (Space)" : "Play (Space)"
                              }
                              aria-label={
                                isPlaying ? "Pause video" : "Play video"
                              }
                            >
                              {isPlaying ? (
                                <Pause className="h-7 w-7 fill-current sm:h-9 sm:w-9" />
                              ) : (
                                <Play className="ml-1 h-7 w-7 fill-current sm:h-9 sm:w-9" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => seekTo(playerTime + 10)}
                              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white shadow-lg backdrop-blur-md transition hover:scale-110 hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-14 sm:w-14"
                              title="Forward 10 seconds"
                              aria-label="Forward 10 seconds"
                            >
                              <RotateCw className="h-5 w-5 sm:h-6 sm:w-6" />
                              <span className="absolute mt-7 text-[9px] font-semibold sm:mt-8">
                                10
                              </span>
                            </button>
                          </div>
                        </div>

                        <div
                          className={`pointer-events-none absolute inset-x-0 bottom-0 z-[4] bg-gradient-to-t from-[#05060b]/95 via-[#080a12]/75 to-transparent px-3 pb-3 pt-14 text-white transition-all duration-300 sm:px-5 sm:pb-4 ${
                            controlsVisible || !isPlaying
                              ? "translate-y-0 opacity-100"
                              : "pointer-events-none translate-y-2 opacity-0"
                          }`}
                        >
                          <div className="pointer-events-auto mb-3 flex items-center gap-3">
                            <span className="min-w-[42px] text-[11px] font-medium tabular-nums text-white/90">
                              {formatTime(playerTime)}
                            </span>
                            <input
                              aria-label="Seek video"
                              type="range"
                              min={0}
                              max={playerDuration || 0}
                              step={0.1}
                              value={Math.min(playerTime, playerDuration || 0)}
                              onChange={(event) =>
                                seekTo(Number(event.target.value))
                              }
                              className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-white/25 accent-violet-400"
                              style={{
                                background: `linear-gradient(to right, #a78bfa ${
                                  playerDuration
                                    ? (playerTime / playerDuration) * 100
                                    : 0
                                }%, rgba(255,255,255,.3) 0%)`,
                              }}
                            />
                            <span className="min-w-[42px] text-right text-[11px] tabular-nums text-white/75">
                              {formatTime(playerDuration)}
                            </span>
                          </div>

                          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                            <div className="flex items-center gap-1 sm:gap-2">
                              <button
                                type="button"
                                onClick={togglePlayback}
                                className="rounded-lg p-2 text-lg transition hover:bg-white/15"
                                aria-label={isPlaying ? "Pause" : "Play"}
                                title="Play / Pause (Space or K)"
                              >
                                {isPlaying ? (
                                  <Pause className="h-5 w-5" />
                                ) : (
                                  <Play className="h-5 w-5 fill-current" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => seekTo(playerTime - 10)}
                                className="rounded-lg px-2 py-2 text-xs font-semibold transition hover:bg-white/15"
                                title="Back 10 seconds (←)"
                                aria-label="Back 10 seconds"
                              >
                                <RotateCcw className="h-4 w-4" />
                                <span className="ml-1 text-[10px]">10</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => seekTo(playerTime + 10)}
                                className="rounded-lg px-2 py-2 text-xs font-semibold transition hover:bg-white/15"
                                title="Forward 10 seconds (→)"
                                aria-label="Forward 10 seconds"
                              >
                                <RotateCw className="h-4 w-4" />
                                <span className="ml-1 text-[10px]">10</span>
                              </button>
                              <div className="ml-1 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={toggleMute}
                                  className="rounded-lg p-2 text-base transition hover:bg-white/15"
                                  aria-label={isMuted ? "Unmute" : "Mute"}
                                  title="Mute / Unmute (M)"
                                >
                                  {isMuted || volume === 0 ? (
                                    <VolumeX className="h-5 w-5" />
                                  ) : volume < 0.5 ? (
                                    <Volume1 className="h-5 w-5" />
                                  ) : (
                                    <Volume2 className="h-5 w-5" />
                                  )}
                                </button>
                                <input
                                  aria-label="Volume"
                                  type="range"
                                  min={0}
                                  max={1}
                                  step={0.05}
                                  value={isMuted ? 0 : volume}
                                  onChange={(event) =>
                                    changeVolume(Number(event.target.value))
                                  }
                                  className="hidden h-1 w-20 cursor-pointer accent-indigo-400 sm:block"
                                />
                              </div>
                            </div>

                            <div className="flex items-center gap-1 sm:gap-2">
                              <label className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-white/90 hover:bg-white/10">
                                <span className="hidden sm:inline">Speed</span>
                                <select
                                  aria-label="Playback speed"
                                  value={playbackRate}
                                  onChange={(event) =>
                                    changePlaybackRate(
                                      Number(event.target.value),
                                    )
                                  }
                                  className="cursor-pointer bg-transparent text-xs font-semibold text-white outline-none"
                                >
                                  {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(
                                    (rate) => (
                                      <option
                                        key={rate}
                                        value={rate}
                                        className="bg-slate-900 text-white"
                                      >
                                        {rate === 1 ? "Normal" : `${rate}x`}
                                      </option>
                                    ),
                                  )}
                                </select>
                              </label>
                              <button
                                type="button"
                                onClick={() => setControlsLocked(true)}
                                className="rounded-lg p-2 text-sm transition hover:bg-white/15"
                                aria-label="Lock video controls"
                                title="Lock controls"
                              >
                                <Lock className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void toggleFullscreen()}
                                className="rounded-lg p-2 text-base transition hover:bg-white/15"
                                aria-label="Toggle fullscreen"
                                title="Fullscreen (F)"
                              >
                                <Maximize className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="flex aspect-video items-center justify-center text-sm text-white">
                    No video available.
                  </div>
                )}
              </div>

              <div className="px-4 py-4 sm:px-6 lg:px-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Current lecture
                    </p>
                    <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                      {activeLecture.title}
                    </h2>
                    {progress?.is_completed && (
                      <p className="mt-2 text-sm font-medium text-green-600">
                        ✓ Lecture completed
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (videoRef.current) {
                          void saveProgress(videoRef.current.currentTime, true);
                        }
                      }}
                      className="rounded-md border px-3 py-2 text-sm transition hover:bg-muted"
                    >
                      Mark as completed
                    </button>
                    <button
                      type="button"
                      onClick={() => void addBookmark()}
                      className="rounded-md border px-3 py-2 text-sm transition hover:bg-muted"
                    >
                      Bookmark current time
                    </button>
                  </div>
                </div>

                {/* Learning navigation tabs */}
                <nav
                  aria-label="Course learning sections"
                  className="mt-5 flex gap-4 overflow-x-auto border-b"
                >
                  {learningTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveLearningTab(tab.id)}
                      aria-current={
                        activeLearningTab === tab.id ? "page" : undefined
                      }
                      className={`-mb-px shrink-0 border-b-2 px-1 pb-3 text-sm transition ${
                        activeLearningTab === tab.id
                          ? "border-primary font-semibold text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                      {tab.id === "qa" && discussions.length > 0 && (
                        <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-xs">
                          {discussions.length}
                        </span>
                      )}
                    </button>
                  ))}
                </nav>

                <div className="min-h-[280px] py-5">
                  {activeLearningTab === "overview" && (
                    <div className="space-y-6">
                      <section>
                        <h3 className="text-lg font-semibold">
                          About this lecture
                        </h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                          {course.description ||
                            "Continue learning with the current lecture and its resources."}
                        </p>
                      </section>

                      <section>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="font-semibold">Lecture resources</h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Download the materials provided for this lecture.
                            </p>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {activeLecture.resource_urls?.length ?? 0} files
                          </span>
                        </div>

                        {activeLecture.resource_urls?.length ? (
                          <ul className="mt-3 divide-y rounded-lg border">
                            {activeLecture.resource_urls.map((resourceKey) => {
                              const fileName =
                                resourceKey.split("/").pop() ?? "Resource file";

                              return (
                                <li
                                  key={resourceKey}
                                  className="flex flex-wrap items-center justify-between gap-3 p-3"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span className="rounded-md bg-muted p-2 text-xs">
                                      PDF
                                    </span>
                                    <div className="min-w-0">
                                      <p className="break-all text-sm font-medium">
                                        {fileName}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        Lecture resource
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={downloadingKey !== null}
                                    onClick={() =>
                                      void downloadResource(
                                        activeLecture.id,
                                        resourceKey,
                                      )
                                    }
                                    className="rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-50"
                                  >
                                    {downloadingKey === resourceKey
                                      ? "Preparing..."
                                      : "Download"}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <p className="mt-3 rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                            No resources available for this lecture yet.
                          </p>
                        )}
                      </section>

                      <section className="space-y-3">
                        <h3 className="font-semibold">Course overview</h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-lg border p-4">
                            <p className="text-xs text-muted-foreground">
                              Modules
                            </p>
                            <p className="mt-1 text-xl font-semibold">
                              {modules.length}
                            </p>
                          </div>
                          <div className="rounded-lg border p-4">
                            <p className="text-xs text-muted-foreground">
                              Lectures
                            </p>
                            <p className="mt-1 text-xl font-semibold">
                              {totalLectures}
                            </p>
                          </div>
                        </div>
                      </section>

                      <section className="space-y-3">
                        <h3 className="font-semibold">Assignments</h3>
                        {assignments.length === 0 ? (
                          <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                            No assignments available yet.
                          </p>
                        ) : (
                          assignments.map((assignment) => {
                            const submission = assignmentResults.find(
                              (result) =>
                                result.assignment_id === assignment.id,
                            );

                            return (
                              <article
                                key={assignment.id}
                                className="rounded-lg border p-4"
                              >
                                <div className="flex flex-wrap justify-between gap-2">
                                  <h4 className="font-medium">
                                    {assignment.title}
                                  </h4>
                                  <span className="text-xs text-muted-foreground">
                                    {submission ? "Submitted" : "Not submitted"}
                                  </span>
                                </div>
                                {assignment.instructions && (
                                  <p className="mt-2 text-sm text-muted-foreground">
                                    {assignment.instructions}
                                  </p>
                                )}
                                {submission && (
                                  <div className="mt-3 rounded-md bg-muted p-3 text-sm">
                                    <p>
                                      Submitted:{" "}
                                      {new Date(
                                        submission.submitted_at,
                                      ).toLocaleString()}
                                    </p>
                                    <p className="mt-1">
                                      {submission.grade === null
                                        ? "Pending review"
                                        : `Grade: ${submission.grade}/100`}
                                    </p>
                                    {submission.feedback && (
                                      <p className="mt-2 whitespace-pre-wrap text-muted-foreground">
                                        {submission.feedback}
                                      </p>
                                    )}
                                  </div>
                                )}
                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                  <input
                                    type="file"
                                    accept=".pdf,.zip,.js,.ts,.py,.txt"
                                    onChange={(event) => {
                                      const file =
                                        event.target.files?.[0] ?? null;
                                      setAssignmentFiles((current) => ({
                                        ...current,
                                        [assignment.id]: file,
                                      }));
                                      setAssignmentMessages((current) => ({
                                        ...current,
                                        [assignment.id]: "",
                                      }));
                                    }}
                                    className="block min-w-0 flex-1 text-xs"
                                  />
                                  <button
                                    type="button"
                                    disabled={
                                      submittingAssignmentId === assignment.id
                                    }
                                    onClick={() =>
                                      void submitAssignment(assignment.id)
                                    }
                                    className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground disabled:opacity-50"
                                  >
                                    {submittingAssignmentId === assignment.id
                                      ? "Submitting..."
                                      : "Submit assignment"}
                                  </button>
                                </div>
                                {assignmentMessages[assignment.id] && (
                                  <p
                                    role="status"
                                    className="mt-2 text-xs text-muted-foreground"
                                  >
                                    {assignmentMessages[assignment.id]}
                                  </p>
                                )}
                                <p className="mt-2 text-xs text-muted-foreground">
                                  Due:{" "}
                                  {assignment.due_date
                                    ? new Date(
                                        assignment.due_date,
                                      ).toLocaleDateString()
                                    : "No deadline"}
                                </p>
                              </article>
                            );
                          })
                        )}
                      </section>

                      <section className="space-y-3">
                        <h3 className="font-semibold">Quizzes</h3>
                        {quizzes.length === 0 ? (
                          <p className="rounded-lg border p-4 text-sm text-muted-foreground">
                            No approved quizzes available yet.
                          </p>
                        ) : (
                          quizzes.map((quiz) => (
                            <article
                              key={quiz.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                            >
                              <div>
                                <h4 className="font-medium">{quiz.title}</h4>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {quiz.is_ai_generated
                                    ? "AI generated quiz"
                                    : "Instructor created quiz"}
                                </p>
                              </div>
                              <Link
                                to={`/quizzes/${quiz.id}/attempt`}
                                className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground"
                              >
                                Start quiz
                              </Link>
                            </article>
                          ))
                        )}
                      </section>
                    </div>
                  )}

                  {activeLearningTab === "qa" && (
                    <section>
                      <div className="mb-4">
                        <h3 className="text-lg font-semibold">
                          Course discussions
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Ask questions and discuss this course with other
                          learners.
                        </p>
                      </div>
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={discussionTitle}
                          onChange={(event) =>
                            setDiscussionTitle(event.target.value)
                          }
                          placeholder="Discussion title"
                          maxLength={200}
                          className="w-full rounded-lg border bg-background p-3 text-sm"
                        />
                        <textarea
                          value={discussionContent}
                          onChange={(event) =>
                            setDiscussionContent(event.target.value)
                          }
                          placeholder="Write your question or message..."
                          rows={4}
                          className="w-full rounded-lg border bg-background p-3 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => void createDiscussion()}
                          disabled={
                            discussionLoading ||
                            !discussionTitle.trim() ||
                            !discussionContent.trim()
                          }
                          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
                        >
                          {discussionLoading
                            ? "Please wait..."
                            : "Post discussion"}
                        </button>
                        {discussionMessage && (
                          <p
                            role="status"
                            className="text-sm text-muted-foreground"
                          >
                            {discussionMessage}
                          </p>
                        )}
                      </div>

                      <div className="mt-6 space-y-3">
                        {discussionLoading && discussions.length === 0 && (
                          <p className="text-sm text-muted-foreground">
                            Loading discussions...
                          </p>
                        )}
                        {!discussionLoading && discussions.length === 0 && (
                          <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                            No discussions yet. Start the first discussion!
                          </p>
                        )}
                        {discussions.map((discussion) => (
                          <article
                            key={discussion.id}
                            className="rounded-lg border p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-medium">
                                {discussion.author_name || "Course member"}
                              </p>
                              <div className="flex items-center gap-2">
                                {discussion.is_pinned && (
                                  <span className="rounded-full bg-muted px-2 py-1 text-xs">
                                    Pinned
                                  </span>
                                )}
                                <span className="text-xs text-muted-foreground">
                                  {new Date(
                                    discussion.created_at,
                                  ).toLocaleString()}
                                </span>
                                {(currentUser?.id === discussion.author_id ||
                                  isInstructor) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      deleteDiscussion(discussion.id)
                                    }
                                    disabled={
                                      deletingDiscussionId === discussion.id
                                    }
                                    className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                  >
                                    {deletingDiscussionId === discussion.id
                                      ? "Deleting..."
                                      : "Delete"}
                                  </button>
                                )}
                              </div>
                            </div>
                            {discussion.title && (
                              <h4 className="mt-3 font-semibold">
                                {discussion.title}
                              </h4>
                            )}
                            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                              {discussion.content}
                            </p>
                            {discussion.parent_id && (
                              <p className="mt-2 text-xs text-muted-foreground">
                                Reply
                              </p>
                            )}
                          </article>
                        ))}
                      </div>
                    </section>
                  )}

                  {activeLearningTab === "notes" && (
                    <section>
                      <h3 className="text-lg font-semibold">
                        My lecture notes
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Save notes at the current playback timestamp.
                      </p>
                      <textarea
                        value={noteContent}
                        onChange={(event) => setNoteContent(event.target.value)}
                        placeholder="Write a note about this moment in the lecture..."
                        rows={4}
                        className="mt-4 w-full rounded-lg border bg-background p-3 text-sm"
                      />
                      <button
                        type="button"
                        disabled={saving || !noteContent.trim()}
                        onClick={() => void addNote()}
                        className="mt-3 rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
                      >
                        {saving ? "Saving..." : "Save note at current time"}
                      </button>

                      <div className="mt-6 space-y-3">
                        {notes.map((note) => (
                          <article
                            key={note.id}
                            className="rounded-lg border p-4"
                          >
                            <button
                              type="button"
                              className="text-sm font-semibold text-primary hover:underline"
                              onClick={() => seekTo(note.timestamp_seconds)}
                            >
                              {formatTime(note.timestamp_seconds)} · Jump to
                              lecture
                            </button>
                            <p className="mt-2 whitespace-pre-wrap text-sm">
                              {note.content}
                            </p>
                          </article>
                        ))}
                        {notes.length === 0 && (
                          <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                            No notes for this lecture yet.
                          </p>
                        )}
                      </div>

                      <div className="mt-8">
                        <h3 className="font-semibold">Bookmarks</h3>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {bookmarks.map((bookmark) => (
                            <button
                              key={bookmark.id}
                              type="button"
                              className="rounded-md border px-3 py-2 text-sm hover:bg-muted"
                              onClick={() => seekTo(bookmark.timestamp_seconds)}
                            >
                              {formatTime(bookmark.timestamp_seconds)}
                            </button>
                          ))}
                          {bookmarks.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                              No bookmarks yet.
                            </p>
                          )}
                        </div>
                      </div>
                    </section>
                  )}

                  {activeLearningTab === "announcements" && (
                    <section>
                      <h3 className="text-lg font-semibold">
                        Course announcements
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Important updates from your instructor.
                      </p>
                      <div className="mt-4 space-y-3">
                        {announcementsLoading ? (
                          <p className="text-sm text-muted-foreground">
                            Loading announcements...
                          </p>
                        ) : announcementsError ? (
                          <p role="alert" className="text-sm text-destructive">
                            {announcementsError}
                          </p>
                        ) : announcements.length === 0 ? (
                          <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                            No announcements published yet.
                          </p>
                        ) : (
                          announcements.map((announcement) => (
                            <article
                              key={announcement.id}
                              className="rounded-lg border p-4"
                            >
                              <h4 className="font-semibold">
                                {announcement.title}
                              </h4>
                              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                                {announcement.message}
                              </p>
                              <p className="mt-3 text-xs text-muted-foreground">
                                Published:{" "}
                                {new Date(
                                  announcement.created_at,
                                ).toLocaleString()}
                              </p>
                            </article>
                          ))
                        )}
                      </div>
                    </section>
                  )}

                  {activeLearningTab === "tools" && (
                    <section className="space-y-6">
                      <div>
                        <h3 className="text-lg font-semibold">
                          AI learning tools
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Use AI tools to review and practice the course
                          material.
                        </p>
                      </div>
                      <LectureSummary lectureId={activeLecture.id} />
                      <AdaptivePracticeQuiz modules={modules} />
                      <ModuleFlashcards modules={modules} />
                    </section>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="m-4 rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
              {message || "No lecture is available for this course yet."}
            </div>
          )}
        </section>

        {/* Course curriculum / AI assistant sidebar */}
        <aside className="min-w-0 overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm xl:sticky xl:top-20 xl:max-h-[calc(100dvh-5rem)] xl:overflow-y-auto">
          <div className="sticky top-0 z-10 flex border-b bg-card">
            <button
              type="button"
              onClick={() => setSidebarTab("content")}
              className={`flex-1 px-3 py-4 text-sm font-medium ${
                sidebarTab === "content"
                  ? "border-b-2 border-primary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Curriculum
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab("assistant")}
              className={`flex-1 px-3 py-4 text-sm font-medium ${
                sidebarTab === "assistant"
                  ? "border-b-2 border-primary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              ✦ AI Assistant
            </button>
          </div>

          {sidebarTab === "content" ? (
            <div className="p-3">
              <div className="mb-3">
                <h2 className="font-semibold">Course curriculum</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {modules.length} sections · {totalLectures} lectures
                </p>
              </div>

              <div className="space-y-2">
                {modules.map((module, moduleIndex) => (
                  <details
                    key={module.id}
                    open={
                      module.lectures.some(
                        (lecture) => lecture.id === activeLecture?.id,
                      ) || moduleIndex === 0
                    }
                    className="overflow-hidden rounded-lg border"
                  >
                    <summary className="cursor-pointer list-none bg-muted/60 px-3 py-3 hover:bg-muted">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">
                          {module.title}
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {module.lectures.length} lectures
                        </span>
                      </div>
                    </summary>
                    <ul className="divide-y">
                      {module.lectures.map((lecture, lectureIndex) => {
                        const isActive = activeLecture?.id === lecture.id;
                        return (
                          <li key={lecture.id}>
                            <button
                              type="button"
                              onClick={() => {
                                void loadLectureData(lecture);
                                setActiveLearningTab("overview");
                              }}
                              className={`flex w-full items-start gap-2 px-3 py-3 text-left transition hover:bg-muted ${
                                isActive ? "bg-primary/5" : ""
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                                  isActive
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {progress?.is_completed && isActive
                                  ? "✓"
                                  : lectureIndex + 1}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span
                                  className={`block text-xs leading-5 ${
                                    isActive
                                      ? "font-semibold text-primary"
                                      : "text-foreground"
                                  }`}
                                >
                                  {lecture.title}
                                </span>
                                <span className="mt-1 block text-[11px] text-muted-foreground">
                                  {isActive ? "Currently learning" : "Lecture"}
                                </span>
                              </span>
                              {isActive && (
                                <span className="mt-1 text-[10px] font-semibold text-primary">
                                  NOW
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                ))}
                {modules.length === 0 && (
                  <p className="p-4 text-sm text-muted-foreground">
                    No course modules available.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="min-w-0 p-2.5">
              <AiTutorPanel courseId={course.id} />
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
