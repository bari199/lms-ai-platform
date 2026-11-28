import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import { useParams, useNavigate } from "react-router";
import axios from "axios";
import api from "@/services/api";

type Lecture = {
  id: string;
  title: string;
  order_index: number;
  video_url?: string | null;
  resource_urls?: string[];
};

type Module = {
  id: string;
  title: string;
  order_index: number;
  lectures?: Lecture[];
};

type ApiResponse<T> = {
  success: boolean;
  data: T;
  message?: string;
};

type CourseContentResponse = {
  success: boolean;
  data: {
    modules?: Module[];
  };
};

type CourseAnalytics = {
  course: {
    id: string;
    title: string;
  };
  overview: {
    enrolled_students: number;
    average_quiz_score: number | null;
    average_quiz_duration_seconds: number | null;
    submitted_attempts: number;
  };
  lecture_analytics: {
    lecture_id: string;
    lecture_title: string;
    duration_seconds: number | null;
    started_students: number;
    completed_students: number;
    drop_off_rate: number | null;
  }[];
};

type CourseAnalyticsResponse = {
  success: boolean;
  data: CourseAnalytics;
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

function getNextOrder(items: { order_index: number }[]): number {
  return Math.max(0, ...items.map((item) => item.order_index)) + 1;
}

function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);

    video.preload = "metadata";

    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(objectUrl);

      if (!Number.isFinite(duration) || duration <= 0) {
        reject(new Error("Unable to determine video duration."));
        return;
      }

      resolve(Math.round(duration));
    };

    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to read video metadata."));
    };

    video.src = objectUrl;
  });
}

export default function CourseContentManagerPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [modules, setModules] = useState<Module[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState("");

  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleOrder, setModuleOrder] = useState("1");

  const [lectureTitle, setLectureTitle] = useState("");
  const [lectureOrder, setLectureOrder] = useState("1");
  const [videoFile, setVideoFile] = useState<File | null>(null);

  const [editingModuleId, setEditingModuleId] = useState("");
  const [editingModuleTitle, setEditingModuleTitle] = useState("");
  const [editingModuleOrder, setEditingModuleOrder] = useState("1");

  const [loading, setLoading] = useState(false);
  const [loadingContent, setLoadingContent] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [selectedLectureId, setSelectedLectureId] = useState("");
  const [resourceFile, setResourceFile] = useState<File | null>(null);

  const [analytics, setAnalytics] = useState<CourseAnalytics | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");

  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementSubmitting, setAnnouncementSubmitting] = useState(false);

  const lectures = modules.flatMap((module) =>
    (module.lectures ?? []).map((lecture) => ({
      ...lecture,
      moduleId: module.id,
      moduleTitle: module.title,
      moduleOrder: module.order_index,
    })),
  );

  useEffect(() => {
    if (!courseId) {
      setLoadingContent(false);
      return;
    }

    let cancelled = false;

    async function loadCourseContent() {
      setLoadingContent(true);
      setError("");

      try {
        const response = await api.get<CourseContentResponse>(
          `/courses/${courseId}/manage`,
        );

        if (!response.data?.success) {
          throw new Error("Failed to load course content.");
        }

        if (cancelled) return;

        const existingModules = [...(response.data.data?.modules ?? [])]
          .map((module) => ({
            ...module,
            lectures: [...(module.lectures ?? [])].sort(
              (a, b) => a.order_index - b.order_index,
            ),
          }))
          .sort((a, b) => a.order_index - b.order_index);

        setModules(existingModules);
        setSelectedModuleId(existingModules[0]?.id ?? "");
        setModuleOrder(String(getNextOrder(existingModules)));
        setLectureOrder(
          String(getNextOrder(existingModules[0]?.lectures ?? [])),
        );
      } catch (err) {
        if (!cancelled) {
          setError(
            getErrorMessage(err, "Failed to load existing course content."),
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingContent(false);
        }
      }
    }

    void loadCourseContent();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  useEffect(() => {
    if (!courseId) {
      setAnalyticsLoading(false);
      return;
    }

    let cancelled = false;

    async function loadAnalytics() {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      try {
        const response = await api.get<CourseAnalyticsResponse>(
          `/courses/${courseId}/analytics`,
        );

        if (!response.data?.success) {
          throw new Error("Failed to load course analytics.");
        }

        if (!cancelled) {
          setAnalytics(response.data.data);
        }
      } catch (err) {
        if (!cancelled) {
          setAnalyticsError(
            getErrorMessage(err, "Failed to load course analytics."),
          );
        }
      } finally {
        if (!cancelled) {
          setAnalyticsLoading(false);
        }
      }
    }

    void loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  function clearNotifications() {
    setError("");
    setMessage("");
  }

  function handleModuleSelection(moduleId: string) {
    setSelectedModuleId(moduleId);

    const module = modules.find((item) => item.id === moduleId);

    setLectureOrder(String(getNextOrder(module?.lectures ?? [])));
    clearNotifications();
  }

  async function handleCreateModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!courseId || loading) return;

    const title = moduleTitle.trim();
    const order = Number(moduleOrder);

    if (!title || !Number.isInteger(order) || order < 1) {
      setError("Enter a valid module title and order.");
      setMessage("");
      return;
    }

    setLoading(true);
    clearNotifications();

    try {
      const response = await api.post<ApiResponse<Module>>(
        `/courses/${courseId}/modules`,
        {
          title,
          order_index: order,
        },
      );

      const createdModule = response.data?.data;

      if (!response.data?.success || !createdModule?.id) {
        throw new Error("Module creation failed.");
      }

      const newModule: Module = {
        ...createdModule,
        lectures: createdModule.lectures ?? [],
      };

      setModules((current) =>
        [...current, newModule].sort((a, b) => a.order_index - b.order_index),
      );

      setSelectedModuleId(newModule.id);
      setModuleTitle("");
      setModuleOrder(
        String(Math.max(order + 1, getNextOrder([...modules, newModule]))),
      );
      setLectureOrder("1");

      setMessage("Module created successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create module."));
    } finally {
      setLoading(false);
    }
  }

  function startEditingModule(module: Module) {
    setEditingModuleId(module.id);
    setEditingModuleTitle(module.title);
    setEditingModuleOrder(String(module.order_index));
    clearNotifications();
  }

  function cancelEditingModule() {
    setEditingModuleId("");
    setEditingModuleTitle("");
    setEditingModuleOrder("1");
  }

  async function handleUpdateModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingModuleId || loading) return;

    const title = editingModuleTitle.trim();
    const order = Number(editingModuleOrder);

    if (!title || !Number.isInteger(order) || order < 1) {
      setError("Enter a valid module title and order.");
      setMessage("");
      return;
    }

    setLoading(true);
    clearNotifications();

    try {
      const response = await api.put<ApiResponse<Module>>(
        `/courses/modules/${editingModuleId}`,
        {
          title,
          order_index: order,
        },
      );

      if (!response.data?.success) {
        throw new Error("Module update failed.");
      }

      const updatedModule = response.data.data;

      setModules((current) =>
        current
          .map((module) =>
            module.id === editingModuleId
              ? {
                  ...module,
                  title: updatedModule?.title ?? title,
                  order_index: updatedModule?.order_index ?? order,
                }
              : module,
          )
          .sort((a, b) => a.order_index - b.order_index),
      );

      setMessage("Module updated successfully.");
      cancelEditingModule();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update module."));
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteModule(module: Module) {
    if (loading) return;

    const confirmed = window.confirm(
      `Delete module "${module.title}"? Its lectures may also be affected.`,
    );

    if (!confirmed) return;

    setLoading(true);
    clearNotifications();

    try {
      const response = await api.delete<ApiResponse<unknown>>(
        `/courses/modules/${module.id}`,
      );

      if (!response.data?.success) {
        throw new Error("Module deletion failed.");
      }

      const remainingModules = modules.filter((item) => item.id !== module.id);

      setModules(remainingModules);

      if (selectedModuleId === module.id) {
        const nextModule = remainingModules[0];

        setSelectedModuleId(nextModule?.id ?? "");
        setLectureOrder(String(getNextOrder(nextModule?.lectures ?? [])));
      }

      if (editingModuleId === module.id) {
        cancelEditingModule();
      }

      setMessage("Module deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete module."));
    } finally {
      setLoading(false);
    }
  }

  function handleVideoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    clearNotifications();

    if (!file) {
      setVideoFile(null);
      return;
    }

    if (!file.type.startsWith("video/")) {
      setVideoFile(null);
      event.target.value = "";
      setError("Please select a valid video file.");
      return;
    }

    setVideoFile(file);
  }

  async function handleUploadLecture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    if (!selectedModuleId) {
      setError("Please select a module.");
      setMessage("");
      return;
    }

    if (!videoFile) {
      setError("Please select a video file.");
      setMessage("");
      return;
    }

    const title = lectureTitle.trim();
    const order = Number(lectureOrder);

    if (!title || !Number.isInteger(order) || order < 1) {
      setError("Enter a valid lecture title and order.");
      setMessage("");
      return;
    }

    setLoading(true);
    clearNotifications();

    try {
      const durationSeconds = await getVideoDuration(videoFile);

      const formData = new FormData();
      formData.append("title", title);
      formData.append("order_index", String(order));
      formData.append("duration_seconds", String(durationSeconds));
      formData.append("video", videoFile);

      const response = await api.post<ApiResponse<Lecture>>(
        `/courses/modules/${selectedModuleId}/video`,
        formData,
      );

      const createdLecture = response.data?.data;

      if (!response.data?.success || !createdLecture?.id) {
        throw new Error("Lecture video upload failed.");
      }

      setModules((current) =>
        current.map((module) =>
          module.id === selectedModuleId
            ? {
                ...module,
                lectures: [
                  ...(module.lectures ?? []).filter(
                    (lecture) => lecture.id !== createdLecture.id,
                  ),
                  createdLecture,
                ].sort((a, b) => a.order_index - b.order_index),
              }
            : module,
        ),
      );

      setLectureTitle("");
      setLectureOrder(String(order + 1));
      setVideoFile(null);

      const fileInput = document.getElementById(
        "lecture-video",
      ) as HTMLInputElement | null;

      if (fileInput) {
        fileInput.value = "";
      }

      setMessage("Lecture created and video uploaded successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to upload lecture video."));
    } finally {
      setLoading(false);
    }
  }

  function handleResourceFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    clearNotifications();

    if (!file) {
      setResourceFile(null);
      return;
    }

    const allowedExtensions = [".pdf", ".ppt", ".pptx"];
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      setResourceFile(null);
      event.target.value = "";
      setError("Only PDF, PPT, and PPTX files are allowed.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setResourceFile(null);
      event.target.value = "";
      setError("Resource files must be 20 MB or smaller.");
      return;
    }

    setResourceFile(file);
  }

  async function handleUploadResource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    if (!selectedLectureId || !resourceFile) {
      setError("Select a lecture and a resource file.");
      setMessage("");
      return;
    }

    setLoading(true);
    clearNotifications();

    try {
      const formData = new FormData();
      formData.append("file", resourceFile);

      const response = await api.post<ApiResponse<Lecture>>(
        `/courses/lectures/${selectedLectureId}/resources`,
        formData,
      );

      if (!response.data?.success) {
        throw new Error("Resource upload failed.");
      }

      const updatedLecture = response.data.data;

      setModules((current) =>
        current.map((module) => ({
          ...module,
          lectures: (module.lectures ?? []).map((lecture) =>
            lecture.id === selectedLectureId
              ? {
                  ...lecture,
                  resource_urls: updatedLecture?.resource_urls ?? [
                    ...(lecture.resource_urls ?? []),
                  ],
                }
              : lecture,
          ),
        })),
      );

      setResourceFile(null);
      setSelectedLectureId("");
      setMessage("Lecture resource uploaded successfully.");

      const input = document.getElementById(
        "lecture-resource",
      ) as HTMLInputElement | null;

      if (input) {
        input.value = "";
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to upload lecture resource."));
    } finally {
      setLoading(false);
    }
  }
  async function handleCreateAnnouncement(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!courseId) return;

    if (!announcementTitle.trim() || !announcementMessage.trim()) {
      setError("Announcement title and message are required.");
      return;
    }

    setAnnouncementSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post(`/courses/${courseId}/announcements`, {
        title: announcementTitle.trim(),
        message: announcementMessage.trim(),
      });

      if (!response.data?.success) {
        throw new Error("Failed to publish announcement.");
      }

      setAnnouncementTitle("");
      setAnnouncementMessage("");

      setMessage("Announcement published successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to publish announcement."));
    } finally {
      setAnnouncementSubmitting(false);
    }
  }

  if (!courseId) {
    return (
      <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border bg-card p-8 shadow-sm">
          <p role="alert" className="font-medium text-destructive">
            Course ID is missing.
          </p>
          <button
            type="button"
            onClick={() => navigate("/instructor/courses/new")}
            className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Back to Create Course
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8 lg:py-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <button
          type="button"
          onClick={() => navigate("/instructor/courses")}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <span aria-hidden="true">←</span>
          Back to My Courses
        </button>

        <header className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
              <div className="max-w-3xl">
                <p className="mb-2 text-xs font-bold tracking-[0.18em] text-primary">
                  INSTRUCTOR WORKSPACE
                </p>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Course Content Manager
                </h1>
                <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
                  Build your course structure, upload lecture videos and
                  learning resources, review student engagement, and share
                  important updates.
                </p>
                <p className="mt-4 break-all text-xs text-muted-foreground">
                  Course ID: {courseId}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/instructor/courses")}
                  className="rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-muted"
                >
                  My Courses
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/instructor/courses/new")}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Create Course
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 border-t bg-muted/20 sm:grid-cols-4">
            <div className="border-b p-5 sm:border-b-0 sm:border-r">
              <p className="text-xs font-medium text-muted-foreground">
                Modules
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {modules.length}
              </p>
            </div>
            <div className="border-b p-5 sm:border-b-0 sm:border-r">
              <p className="text-xs font-medium text-muted-foreground">
                Lectures
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {lectures.length}
              </p>
            </div>
            <div className="border-r p-5">
              <p className="text-xs font-medium text-muted-foreground">
                Resources
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {lectures.reduce(
                  (total, lecture) =>
                    total + (lecture.resource_urls?.length ?? 0),
                  0,
                )}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-muted-foreground">
                Enrolled Students
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {analytics?.overview.enrolled_students ?? "—"}
              </p>
            </div>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400"
          >
            {message}
          </div>
        )}

        {loadingContent ? (
          <section
            className="rounded-2xl border bg-card p-8 text-sm text-muted-foreground shadow-sm"
            aria-live="polite"
          >
            Loading course content...
          </section>
        ) : (
          <>
            <section className="grid gap-6 xl:grid-cols-2">
              <div className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-7">
                <div>
                  <p className="text-xs font-bold tracking-wider text-primary">
                    COURSE STRUCTURE
                  </p>
                  <h2 className="mt-2 text-xl font-bold tracking-tight">
                    1. Create Module
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Divide your course into clear learning sections.
                  </p>
                </div>

                <form onSubmit={handleCreateModule} className="space-y-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="module-title"
                      className="text-sm font-semibold"
                    >
                      Module title
                    </label>
                    <input
                      id="module-title"
                      type="text"
                      required
                      maxLength={200}
                      value={moduleTitle}
                      onChange={(event) => setModuleTitle(event.target.value)}
                      placeholder="e.g. Introduction to Web Development"
                      className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="module-order"
                      className="text-sm font-semibold"
                    >
                      Module order
                    </label>
                    <input
                      id="module-order"
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={moduleOrder}
                      onChange={(event) => setModuleOrder(event.target.value)}
                      className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {loading ? "Please wait..." : "Create Module"}
                  </button>
                </form>
              </div>

              <div className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-7">
                <div>
                  <p className="text-xs font-bold tracking-wider text-primary">
                    CONTENT ORGANIZATION
                  </p>
                  <h2 className="mt-2 text-xl font-bold tracking-tight">
                    2. Manage Modules
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Edit module names and control their display order.
                  </p>
                </div>

                {modules.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-6 text-center">
                    <p className="text-sm font-medium">No modules yet</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Create your first module to start adding lectures.
                    </p>
                  </div>
                ) : (
                  <div className="max-h-[440px] space-y-3 overflow-y-auto pr-1">
                    {modules.map((module) => (
                      <div
                        key={module.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border bg-background p-4 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <p className="break-words font-semibold">
                            <span className="mr-2 text-primary">
                              {String(module.order_index).padStart(2, "0")}
                            </span>
                            {module.title}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {module.lectures?.length ?? 0} lectures
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => startEditingModule(module)}
                            disabled={loading}
                            className="rounded-lg border px-3 py-2 text-xs font-semibold transition-colors hover:bg-muted disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteModule(module)}
                            disabled={loading}
                            className="rounded-lg border border-destructive/30 px-3 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/5 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {editingModuleId && (
                  <form
                    onSubmit={handleUpdateModule}
                    className="space-y-4 rounded-xl border border-primary/30 bg-primary/5 p-4"
                  >
                    <div>
                      <h3 className="font-bold">Edit Module</h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Update the selected module details.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="edit-module-title"
                        className="text-sm font-semibold"
                      >
                        Module title
                      </label>
                      <input
                        id="edit-module-title"
                        type="text"
                        required
                        maxLength={200}
                        value={editingModuleTitle}
                        onChange={(event) =>
                          setEditingModuleTitle(event.target.value)
                        }
                        className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="edit-module-order"
                        className="text-sm font-semibold"
                      >
                        Module order
                      </label>
                      <input
                        id="edit-module-order"
                        type="number"
                        min="1"
                        step="1"
                        required
                        value={editingModuleOrder}
                        onChange={(event) =>
                          setEditingModuleOrder(event.target.value)
                        }
                        className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                      >
                        {loading ? "Saving..." : "Save Changes"}
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={cancelEditingModule}
                        className="rounded-xl border px-4 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </section>

            <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-7">
              <div>
                <p className="text-xs font-bold tracking-wider text-primary">
                  VIDEO CONTENT
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-tight">
                  3. Upload Lecture Video
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add a lecture to a module and upload its video file.
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="module-select"
                    className="text-sm font-semibold"
                  >
                    Select a module
                  </label>
                  <select
                    id="module-select"
                    required
                    value={selectedModuleId}
                    onChange={(event) =>
                      handleModuleSelection(event.target.value)
                    }
                    className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Choose a module</option>
                    {modules.map((module) => (
                      <option key={module.id} value={module.id}>
                        {module.order_index}. {module.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="lecture-title"
                    className="text-sm font-semibold"
                  >
                    Lecture title
                  </label>
                  <input
                    id="lecture-title"
                    type="text"
                    required
                    maxLength={200}
                    value={lectureTitle}
                    onChange={(event) => setLectureTitle(event.target.value)}
                    placeholder="e.g. What is HTML?"
                    className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="lecture-order"
                    className="text-sm font-semibold"
                  >
                    Lecture order
                  </label>
                  <input
                    id="lecture-order"
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={lectureOrder}
                    onChange={(event) => setLectureOrder(event.target.value)}
                    className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="lecture-video"
                    className="text-sm font-semibold"
                  >
                    Video file
                  </label>
                  <input
                    id="lecture-video"
                    type="file"
                    accept="video/*"
                    required
                    onChange={handleVideoChange}
                    className="w-full rounded-xl border bg-background p-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary"
                  />
                  {videoFile && (
                    <p className="break-all text-xs text-muted-foreground">
                      Selected: {videoFile.name} (
                      {(videoFile.size / (1024 * 1024)).toFixed(1)} MB)
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-dashed bg-muted/20 p-4 text-sm text-muted-foreground">
                Video duration is detected from the selected file before upload.
                Supported video types are controlled by the existing browser
                file selection and backend upload validation.
              </div>

              <button
                type="button"
                onClick={() => {
                  const form = document.getElementById(
                    "lecture-upload-form",
                  ) as HTMLFormElement | null;
                  form?.requestSubmit();
                }}
                disabled={
                  loading ||
                  !selectedModuleId ||
                  !videoFile ||
                  modules.length === 0
                }
                className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Uploading..." : "Create Lecture & Upload Video"}
              </button>
              <form
                id="lecture-upload-form"
                onSubmit={handleUploadLecture}
                className="hidden"
              />
            </section>

            <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-7">
              <div>
                <p className="text-xs font-bold tracking-wider text-primary">
                  LEARNING MATERIALS
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-tight">
                  4. Upload PDF / Slides
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Attach PDF or PowerPoint resources to an existing lecture.
                </p>
              </div>

              <form
                onSubmit={handleUploadResource}
                className="grid gap-5 lg:grid-cols-2"
              >
                <div className="space-y-2">
                  <label
                    htmlFor="resource-lecture"
                    className="text-sm font-semibold"
                  >
                    Select lecture
                  </label>
                  <select
                    id="resource-lecture"
                    required
                    value={selectedLectureId}
                    onChange={(event) =>
                      setSelectedLectureId(event.target.value)
                    }
                    className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Choose a lecture</option>
                    {lectures.map((lecture) => (
                      <option key={lecture.id} value={lecture.id}>
                        {lecture.moduleTitle} — {lecture.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="lecture-resource"
                    className="text-sm font-semibold"
                  >
                    PDF or PowerPoint file
                  </label>
                  <input
                    id="lecture-resource"
                    type="file"
                    accept=".pdf,.ppt,.pptx"
                    required
                    onChange={handleResourceFileChange}
                    className="w-full rounded-xl border bg-background p-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary"
                  />
                  {resourceFile && (
                    <p className="break-all text-xs text-muted-foreground">
                      Selected: {resourceFile.name} (
                      {(resourceFile.size / (1024 * 1024)).toFixed(1)} MB)
                    </p>
                  )}
                </div>

                <div className="flex flex-col justify-end gap-2 lg:col-span-2">
                  <p className="text-xs text-muted-foreground">
                    Allowed formats: PDF, PPT, PPTX. Maximum file size: 20 MB.
                  </p>
                  <button
                    type="submit"
                    disabled={loading || !selectedLectureId || !resourceFile}
                    className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-fit"
                  >
                    {loading ? "Uploading..." : "Upload Resource"}
                  </button>
                </div>
              </form>
            </section>

            <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-7">
              <div>
                <p className="text-xs font-bold tracking-wider text-primary">
                  COURSE LIBRARY
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-tight">
                  5. Uploaded Lectures
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Review the lectures and attached resources in each module.
                </p>
              </div>

              {lectures.length === 0 ? (
                <div className="rounded-xl border border-dashed p-8 text-center">
                  <p className="font-semibold">No lectures uploaded yet</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Upload your first lecture video to see it listed here.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {modules
                    .filter((module) => (module.lectures?.length ?? 0) > 0)
                    .map((module) => (
                      <div key={module.id} className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                          <h3 className="font-bold">
                            {module.order_index}. {module.title}
                          </h3>
                          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                            {module.lectures?.length ?? 0} lectures
                          </span>
                        </div>

                        <ul className="grid gap-3 lg:grid-cols-2">
                          {[...(module.lectures ?? [])]
                            .sort((a, b) => a.order_index - b.order_index)
                            .map((lecture) => (
                              <li
                                key={lecture.id}
                                className="rounded-xl border bg-background p-4"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="break-words font-semibold">
                                      <span className="mr-2 text-primary">
                                        {lecture.order_index}.
                                      </span>
                                      {lecture.title}
                                    </p>
                                    <p className="mt-2 text-xs text-muted-foreground">
                                      {lecture.video_url
                                        ? "Video uploaded"
                                        : "Lecture created"}
                                    </p>
                                  </div>
                                  <span className="shrink-0 rounded-lg bg-muted px-2.5 py-1 text-xs font-medium">
                                    Lecture
                                  </span>
                                </div>
                                <div className="mt-4 border-t pt-3">
                                  <p className="text-xs text-muted-foreground">
                                    {(lecture.resource_urls?.length ?? 0) > 0
                                      ? `${lecture.resource_urls!.length} resource file(s) uploaded`
                                      : "No PDF or slides uploaded"}
                                  </p>
                                </div>
                              </li>
                            ))}
                        </ul>
                      </div>
                    ))}
                </div>
              )}
            </section>

            <section className="space-y-6 rounded-2xl border bg-card p-6 shadow-sm sm:p-7">
              <div>
                <p className="text-xs font-bold tracking-wider text-primary">
                  PERFORMANCE OVERVIEW
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-tight">
                  6. Course Analytics
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Track student engagement, lecture completion and quiz
                  performance.
                </p>
              </div>

              {analyticsLoading && (
                <div className="rounded-xl border bg-muted/20 p-5 text-sm text-muted-foreground">
                  Loading analytics...
                </div>
              )}

              {analyticsError && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive"
                >
                  {analyticsError}
                </p>
              )}

              {!analyticsLoading && !analyticsError && analytics && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border bg-background p-5">
                      <p className="text-sm text-muted-foreground">
                        Enrolled Students
                      </p>
                      <p className="mt-2 text-3xl font-bold tabular-nums">
                        {analytics.overview.enrolled_students}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-background p-5">
                      <p className="text-sm text-muted-foreground">
                        Average Quiz Score
                      </p>
                      <p className="mt-2 text-3xl font-bold tabular-nums">
                        {analytics.overview.average_quiz_score !== null
                          ? `${analytics.overview.average_quiz_score}%`
                          : "N/A"}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-background p-5">
                      <p className="text-sm text-muted-foreground">
                        Average Quiz Duration
                      </p>
                      <p className="mt-2 text-3xl font-bold tabular-nums">
                        {analytics.overview.average_quiz_duration_seconds !==
                        null
                          ? `${Math.floor(
                              analytics.overview.average_quiz_duration_seconds /
                                60,
                            )}m ${
                              analytics.overview.average_quiz_duration_seconds %
                              60
                            }s`
                          : "N/A"}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-background p-5">
                      <p className="text-sm text-muted-foreground">
                        Submitted Attempts
                      </p>
                      <p className="mt-2 text-3xl font-bold tabular-nums">
                        {analytics.overview.submitted_attempts}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-bold">
                        Per-Lecture Drop-off
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Compare lecture starts, completions and drop-off rates.
                      </p>
                    </div>

                    {analytics.lecture_analytics.length === 0 ? (
                      <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                        No lecture analytics available yet.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {analytics.lecture_analytics.map((lecture) => (
                          <div
                            key={lecture.lecture_id}
                            className="rounded-xl border bg-background p-5"
                          >
                            <h4 className="break-words font-semibold">
                              {lecture.lecture_title}
                            </h4>
                            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                              <div>
                                <p className="text-xs text-muted-foreground">
                                  Started
                                </p>
                                <p className="mt-1 text-lg font-bold tabular-nums">
                                  {lecture.started_students}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">
                                  Completed
                                </p>
                                <p className="mt-1 text-lg font-bold tabular-nums">
                                  {lecture.completed_students}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">
                                  Drop-off Rate
                                </p>
                                <p className="mt-1 text-lg font-bold tabular-nums">
                                  {lecture.drop_off_rate !== null
                                    ? `${lecture.drop_off_rate}%`
                                    : "N/A"}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">
                                  Lecture Duration
                                </p>
                                <p className="mt-1 text-lg font-bold tabular-nums">
                                  {lecture.duration_seconds !== null
                                    ? `${Math.floor(
                                        lecture.duration_seconds / 60,
                                      )}m`
                                    : "N/A"}
                                </p>
                              </div>
                            </div>
                            {lecture.drop_off_rate !== null && (
                              <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                                <div
                                  className="h-full rounded-full bg-primary"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.max(0, lecture.drop_off_rate),
                                    )}%`,
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <p className="text-xs leading-5 text-muted-foreground">
                    Note: Lecture drop-off is calculated among students with
                    recorded progress. Quiz duration is an approximate
                    time-on-task metric based on submitted attempts.
                  </p>
                </>
              )}
            </section>

            <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-7">
              <div>
                <p className="text-xs font-bold tracking-wider text-primary">
                  STUDENT COMMUNICATION
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-tight">
                  7. Course Announcements
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Publish important updates and notify all enrolled students.
                </p>
              </div>

              <form onSubmit={handleCreateAnnouncement} className="space-y-4">
                <div className="space-y-2">
                  <label
                    htmlFor="announcement-title"
                    className="text-sm font-semibold"
                  >
                    Announcement Title
                  </label>
                  <input
                    id="announcement-title"
                    type="text"
                    value={announcementTitle}
                    onChange={(event) =>
                      setAnnouncementTitle(event.target.value)
                    }
                    maxLength={200}
                    required
                    placeholder="Example: Week 1 Update"
                    className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="announcement-message"
                    className="text-sm font-semibold"
                  >
                    Announcement Message
                  </label>
                  <textarea
                    id="announcement-message"
                    value={announcementMessage}
                    onChange={(event) =>
                      setAnnouncementMessage(event.target.value)
                    }
                    required
                    rows={5}
                    placeholder="Write your announcement for enrolled students..."
                    className="w-full resize-y rounded-xl border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={
                    announcementSubmitting ||
                    !announcementTitle.trim() ||
                    !announcementMessage.trim()
                  }
                  className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {announcementSubmitting
                    ? "Publishing..."
                    : "Publish Announcement"}
                </button>
              </form>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
