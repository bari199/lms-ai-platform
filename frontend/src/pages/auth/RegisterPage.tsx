import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import {
  BookOpen,
  GraduationCap,
  Sparkles,
  ArrowRight,
  UserRound,
  Presentation,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/services/api";

interface RegisterResponse {
  success: boolean;
  message: string;
  data?: {
    id: string;
    full_name: string;
    email: string;
    created_at: string;
  };
}

export default function RegisterPage() {
  const navigate = useNavigate();

  const [role, setRole] = useState<"student" | "instructor">("student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setIsError(false);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setIsError(true);
      setMessage("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setIsError(true);
      setMessage("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post<RegisterResponse>("/auth/register", {
        name: trimmedName,
        email: trimmedEmail,
        password,
        role,
      });

      const result = response.data;

      if (!result.success) {
        throw new Error(result.message || "Registration failed.");
      }

      navigate("/login", {
        replace: true,
        state: {
          registrationSuccess: true,
          email: trimmedEmail,
        },
      });
    } catch (error: unknown) {
      let errorMessage = "Unable to create your account. Please try again.";

      if (typeof error === "object" && error !== null && "response" in error) {
        const responseError = error.response;

        if (
          typeof responseError === "object" &&
          responseError !== null &&
          "data" in responseError
        ) {
          const data = responseError.data;

          if (
            typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
          ) {
            errorMessage = data.message;
          }
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }

      setIsError(true);
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f7fc] text-slate-900">
      <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-2">
        {/* Left branding section */}
        <section className="relative hidden overflow-hidden bg-[#21143d] px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

          <Link to="/" className="relative flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight">LMS-AI</span>
              <p className="text-xs text-purple-200">Learning Platform</p>
            </div>
          </Link>

          <div className="relative max-w-lg">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-purple-100">
              <Sparkles className="h-4 w-4" />
              Start something great
            </div>

            <h1 className="text-5xl font-bold leading-tight tracking-tight xl:text-6xl">
              Your future
              <br />
              starts with
              <span className="text-purple-300"> learning.</span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-purple-100/75">
              Create your account, explore new possibilities, and build skills
              that move your career forward.
            </p>

            <div className="mt-12 space-y-4">
              <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-400/20">
                  <BookOpen className="h-5 w-5 text-purple-200" />
                </div>
                <div>
                  <p className="font-semibold">Learn at your own pace</p>
                  <p className="mt-1 text-sm text-purple-100/70">
                    Build knowledge one lesson at a time.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-400/20">
                  <Sparkles className="h-5 w-5 text-purple-200" />
                </div>
                <div>
                  <p className="font-semibold">AI-powered learning</p>
                  <p className="mt-1 text-sm text-purple-100/70">
                    Get support throughout your learning journey.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="relative text-sm text-purple-200/60">
            © {new Date().getFullYear()} LMS-AI. All rights reserved.
          </p>
        </section>

        {/* Right registration section */}
        <section className="flex items-center justify-center px-5 py-12 sm:px-8">
          <div className="w-full max-w-md">
            <Link to="/" className="mb-8 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <span className="text-lg font-bold">Coder Bari</span>
                <p className="text-xs text-muted-foreground">
                  Learning Platform
                </p>
              </div>
            </Link>

            <div className="mb-7">
              <p className="mb-3 text-sm font-semibold text-primary">
                GET STARTED
              </p>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Create your account
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Join Coder Bari and start your learning journey today.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-semibold">
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your full name"
                  className="h-12 w-full rounded-xl border border-input bg-white px-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-semibold">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="h-12 w-full rounded-xl border border-input bg-white px-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-semibold">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Create a password"
                  className="h-12 w-full rounded-xl border border-input bg-white px-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
                <p className="text-xs text-muted-foreground">
                  Use at least 8 characters.
                </p>
              </div>

              <fieldset className="space-y-3">
                <legend className="text-sm font-semibold">
                  Choose your account type
                </legend>

                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                      role === "student"
                        ? "border-primary bg-primary/5 ring-2 ring-primary/10"
                        : "border-input bg-white hover:border-primary/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value="student"
                      checked={role === "student"}
                      onChange={() => setRole("student")}
                      className="accent-primary"
                    />
                    <UserRound className="h-5 w-5 text-primary" />
                    <span className="text-sm font-semibold">Student</span>
                  </label>

                  <label
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                      role === "instructor"
                        ? "border-primary bg-primary/5 ring-2 ring-primary/10"
                        : "border-input bg-white hover:border-primary/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value="instructor"
                      checked={role === "instructor"}
                      onChange={() => setRole("instructor")}
                      className="accent-primary"
                    />
                    <Presentation className="h-5 w-5 text-primary" />
                    <span className="text-sm font-semibold">Instructor</span>
                  </label>
                </div>
              </fieldset>

              {message && (
                <p
                  role={isError ? "alert" : "status"}
                  aria-live="polite"
                  className={`rounded-lg p-3 text-sm ${
                    isError
                      ? "bg-destructive/10 text-destructive"
                      : "bg-green-600/10 text-green-700"
                  }`}
                >
                  {message}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-primary/15"
              >
                {loading ? (
                  "Creating account..."
                ) : (
                  <>
                    Create account
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <div className="my-7 border-t border-border" />

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-primary hover:underline"
              >
                Sign in
              </Link>
            </p>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              By creating an account, you can start learning with Coder Bari.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
