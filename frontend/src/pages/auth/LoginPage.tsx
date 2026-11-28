import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { BookOpen, GraduationCap, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/services/api";
import { useDispatch } from "react-redux";
import { setAccessToken } from "@/services/tokenStorage";
import type { AppDispatch } from "@/store";
import { setUser } from "@/store/authSlice";

interface LoginResponse {
  success: boolean;
  message: string;
  data?: {
    user: {
      id: string;
      full_name: string;
      email: string;
      roles: string[];
    };
    accessToken: string;
  };
}

interface RegistrationState {
  registrationSuccess?: boolean;
  email?: string;
}

export default function LoginPage() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();

  const registrationState = location.state as RegistrationState | null;

  const [email, setEmail] = useState(registrationState?.email ?? "");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isError, setIsError] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setIsError(false);
    setLoading(true);

    try {
      const response = await api.post<LoginResponse>("/auth/login", {
        email: email.trim(),
        password,
      });

      const result = response.data;

      if (!result.success || !result.data) {
        setIsError(true);
        setMessage(result.message || "Login failed.");
        return;
      }

      const { user, accessToken } = result.data;

      setAccessToken(accessToken);
      dispatch(setUser(user));

      navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      setIsError(true);

      let apiMessage = "Unable to log in. Please try again.";

      if (typeof error === "object" && error !== null && "response" in error) {
        const errorResponse = error.response;

        if (
          typeof errorResponse === "object" &&
          errorResponse !== null &&
          "data" in errorResponse
        ) {
          const errorData = errorResponse.data;

          if (
            typeof errorData === "object" &&
            errorData !== null &&
            "message" in errorData &&
            typeof errorData.message === "string"
          ) {
            apiMessage = errorData.message;
          }
        }
      }

      setMessage(apiMessage);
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
              Your learning journey starts here
            </div>

            <h1 className="text-5xl font-bold leading-tight tracking-tight xl:text-6xl">
              Learn today.
              <br />
              Build your
              <span className="text-purple-300"> tomorrow.</span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-purple-100/75">
              Discover new skills, learn from structured courses, and take the
              next step toward your goals.
            </p>

            <div className="mt-12 rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-400/20">
                  <BookOpen className="h-6 w-6 text-purple-200" />
                </div>
                <div>
                  <p className="font-semibold">Keep learning, keep growing</p>
                  <p className="mt-1 text-sm text-purple-100/70">
                    Your next opportunity begins with knowledge.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="relative text-sm text-purple-200/60">
            © {new Date().getFullYear()} LMS-AI. All rights reserved.
          </p>
        </section>

        {/* Right login section */}
        <section className="flex items-center justify-center px-5 py-12 sm:px-8">
          <div className="w-full max-w-md">
            <Link to="/" className="mb-10 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <span className="text-lg font-bold">LMS-AI</span>
                <p className="text-xs text-muted-foreground">
                  Learning Platform
                </p>
              </div>
            </Link>

            <div className="mb-8">
              <p className="mb-3 text-sm font-semibold text-primary">
                WELCOME BACK
              </p>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Sign in to your account
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Enter your details to continue your learning journey.
              </p>
            </div>

            {registrationState?.registrationSuccess && (
              <div
                role="status"
                aria-live="polite"
                className="mb-6 rounded-xl border border-green-600/20 bg-green-600/10 p-4 text-sm text-green-700"
              >
                Account created successfully. Please sign in.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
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
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="h-12 w-full rounded-xl border border-input bg-white px-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>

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
                  "Signing in..."
                ) : (
                  <>
                    Sign in to your account
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <div className="my-7 border-t border-border" />

            <p className="text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                to="/register"
                className="font-semibold text-primary hover:underline"
              >
                Create an account
              </Link>
            </p>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              Want to explore first?{" "}
              <Link
                to="/courses"
                className="font-semibold text-primary hover:underline"
              >
                Browse courses
              </Link>
            </p>

            <p className="mt-10 text-center text-xs text-muted-foreground">
              Secure sign in · LMS-AI Learning Platform
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
