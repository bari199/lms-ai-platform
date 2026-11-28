import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useSelector } from "react-redux";
import axios from "axios";
import {
  ArrowLeft,
  BookOpen,
  ImagePlus,
  IndianRupee,
  Loader2,
  UploadCloud,
} from "lucide-react";

import api from "@/services/api";
import type { RootState } from "@/store";

interface CreatedCourse {
  id?: string;
  course_id?: string;
  title?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  course?: T;
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message || error.message || "Something went wrong."
    );
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function CreateCoursePage() {
  const navigate = useNavigate();

  const roles = useSelector((state: RootState) => state.auth.user?.roles ?? []);
  const isInstructor = roles.includes("instructor");

  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("beginner");
  const [price, setPrice] = useState("0");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleThumbnailChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    setError("");
    setSuccess("");

    if (!file) {
      setThumbnail(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Please upload a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Thumbnail size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    setThumbnail(file);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isInstructor || loading) return;

    setError("");
    setSuccess("");

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedCategory = category.trim();
    const parsedPrice = Number(price);

    if (!trimmedTitle || !trimmedDescription || !trimmedCategory) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Please enter a valid non-negative course price.");
      return;
    }

    if (!Number.isInteger(parsedPrice * 100)) {
      setError("Course price can have a maximum of two decimal places.");
      return;
    }

    if (!["beginner", "intermediate", "advanced"].includes(difficulty)) {
      setError("Please select a valid difficulty level.");
      return;
    }

    const formData = new FormData();
    formData.append("title", trimmedTitle);
    formData.append("description", trimmedDescription);
    formData.append("category", trimmedCategory);
    formData.append("difficulty", difficulty);
    formData.append("price", String(parsedPrice));

    if (thumbnail) {
      formData.append("thumbnail", thumbnail);
    }

    try {
      setLoading(true);

      const response = await api.post<ApiResponse<CreatedCourse>>(
        "/courses",
        formData,
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Course creation failed.");
      }

      const createdCourse = response.data.course || response.data.data;

      const courseId = createdCourse?.id || createdCourse?.course_id;

      if (!courseId) {
        throw new Error("Course created, but course ID was not returned.");
      }

      setSuccess("Course created successfully!");

      navigate(`/instructor/courses/${courseId}/content`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!isInstructor) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border bg-card p-8 text-center shadow-sm">
          <BookOpen className="mx-auto mb-4 h-10 w-10 text-primary" />
          <h1 className="text-xl font-bold">Instructor Access Required</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You need an instructor account to create a course.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/instructor/courses"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Courses
        </Link>

        <div className="mb-8">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Create a New Course
          </h1>
          <p className="mt-2 text-muted-foreground">
            Share your knowledge and create a learning experience for students.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border bg-card shadow-sm"
        >
          <div className="space-y-7 p-5 sm:p-8">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="rounded-xl border border-green-500/30 bg-green-500/5 px-4 py-3 text-sm text-green-700"
              >
                {success}
              </div>
            )}

            <section className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">Course Information</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Start with the basic details of your course.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="course-title" className="text-sm font-medium">
                  Course Title *
                </label>
                <input
                  id="course-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Complete React Developer Course"
                  required
                  className="h-12 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="course-description"
                  className="text-sm font-medium"
                >
                  Course Description *
                </label>
                <textarea
                  id="course-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe what students will learn..."
                  required
                  rows={5}
                  className="w-full resize-y rounded-xl border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label
                    htmlFor="course-category"
                    className="text-sm font-medium"
                  >
                    Category *
                  </label>
                  <input
                    id="course-category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    placeholder="e.g. Web Development"
                    required
                    className="h-12 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="course-difficulty"
                    className="text-sm font-medium"
                  >
                    Difficulty Level *
                  </label>
                  <select
                    id="course-difficulty"
                    value={difficulty}
                    onChange={(event) => setDifficulty(event.target.value)}
                    className="h-12 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>
            </section>

            <div className="border-t" />

            <section className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">Pricing</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Set your course price. Enter 0 for a free course.
                </p>
              </div>

              <div className="space-y-2">
                <label htmlFor="course-price" className="text-sm font-medium">
                  Course Price (INR) *
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="course-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    required
                    className="h-12 w-full rounded-xl border bg-background pl-10 pr-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>
              </div>
            </section>

            <div className="border-t" />

            <section className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold">Course Thumbnail</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upload an image to represent your course. This is optional.
                </p>
              </div>

              <label
                htmlFor="course-thumbnail"
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-muted/20 px-5 py-10 text-center transition hover:border-primary/50 hover:bg-primary/5"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {thumbnail ? (
                    <ImagePlus className="h-6 w-6" />
                  ) : (
                    <UploadCloud className="h-6 w-6" />
                  )}
                </div>
                <span className="text-sm font-semibold">
                  {thumbnail ? thumbnail.name : "Click to upload thumbnail"}
                </span>
                <span className="mt-1 text-xs text-muted-foreground">
                  JPEG, PNG or WebP · Maximum 5 MB
                </span>
                <input
                  id="course-thumbnail"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleThumbnailChange}
                  className="sr-only"
                />
              </label>
            </section>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t bg-muted/20 px-5 py-5 sm:flex-row sm:justify-end sm:px-8">
            <Link
              to="/instructor/courses"
              className="inline-flex h-11 items-center justify-center rounded-xl border px-5 text-sm font-semibold transition hover:bg-muted"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Creating Course..." : "Create Course"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
