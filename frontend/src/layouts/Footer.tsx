import { Link } from "react-router";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  Library,
  Sparkles,
} from "lucide-react";

const exploreLinks = [
  { label: "Home", to: "/" },
  { label: "Explore courses", to: "/courses" },
  { label: "My learning", to: "/my-courses" },
];

const learningHighlights = [
  { label: "Structured courses", icon: BookOpen },
  { label: "AI-powered learning", icon: Sparkles },
  { label: "Learning progress", icon: Library },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-slate-800 bg-[#101522] text-slate-300">
      <div className="h-1 w-full bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-500" />

      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-12">
          <div className="max-w-sm">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-950/30">
                <GraduationCap size={24} strokeWidth={2.2} />
              </span>
              <span className="text-xl font-bold tracking-tight text-white">
                Learning <span className="text-violet-400">Platform</span>
              </span>
            </Link>

            <p className="mt-5 text-sm leading-7 text-slate-400">
              Learn new skills, explore practical courses, and make steady
              progress with a learning experience designed around you.
            </p>

            <Link
              to="/courses"
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-violet-400/30 bg-violet-500/10 px-4 py-2.5 text-sm font-semibold text-violet-200 transition hover:border-violet-300/60 hover:bg-violet-500/20 hover:text-white"
            >
              Discover courses
              <ArrowRight size={16} />
            </Link>
          </div>

          <nav aria-label="Explore">
            <h2 className="text-sm font-semibold tracking-wide text-white">
              Explore
            </h2>
            <ul className="mt-5 space-y-3.5">
              {exploreLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm text-slate-400 transition hover:text-violet-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-semibold tracking-wide text-white">
              Learning
            </h2>
            <ul className="mt-5 space-y-3.5">
              {learningHighlights.map(({ label, icon: Icon }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-2 text-sm text-slate-400"
                >
                  <Icon size={15} className="shrink-0 text-violet-400" />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Account">
            <h2 className="text-sm font-semibold tracking-wide text-white">
              Account
            </h2>
            <ul className="mt-5 space-y-3.5">
              <li>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-violet-300"
                >
                  <LayoutDashboard size={15} />
                  Dashboard
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="text-sm text-slate-400 transition hover:text-violet-300"
                >
                  Sign in
                </Link>
              </li>
              <li>
                <Link
                  to="/register"
                  className="text-sm text-slate-400 transition hover:text-violet-300"
                >
                  Create account
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="my-9 border-t border-slate-800" />

        <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} Learning Platform. All rights reserved.
          </p>
          <p className="text-xs text-slate-500">Learn. Practice. Progress.</p>
        </div>
      </div>
    </footer>
  );
}
