import {
  BookOpen,
  GraduationCap,
  PlusCircle,
  ShieldCheck,
  FolderOpen,
} from "lucide-react";
import { Link } from "react-router";

interface DashboardQuickActionsProps {
  isStudent: boolean;
  isInstructor: boolean;
  isAdmin: boolean;
}

const actions = [
  {
    title: "Browse Courses",
    description: "Discover new skills and courses.",
    href: "/courses",
    icon: BookOpen,
    roles: ["student", "instructor", "admin"],
  },
  {
    title: "My Learning",
    description: "Continue your enrolled courses.",
    href: "/my-courses",
    icon: GraduationCap,
    roles: ["student"],
  },
  {
    title: "Create Course",
    description: "Share your knowledge with learners.",
    href: "/instructor/courses/new",
    icon: PlusCircle,
    roles: ["instructor"],
  },
  {
    title: "Manage Courses",
    description: "View your courses and approval status.",
    href: "/instructor/courses",
    icon: FolderOpen,
    roles: ["instructor"],
  },
  {
    title: "Review Courses",
    description: "Review courses awaiting approval.",
    href: "/admin/courses",
    icon: ShieldCheck,
    roles: ["admin"],
  },
];

export default function DashboardQuickActions({
  isStudent,
  isInstructor,
  isAdmin,
}: DashboardQuickActionsProps) {
  const userRoles = [
    ...(isStudent ? ["student"] : []),
    ...(isInstructor ? ["instructor"] : []),
    ...(isAdmin ? ["admin"] : []),
  ];

  const visibleActions = actions.filter((action) =>
    action.roles.some((role) => userRoles.includes(role)),
  );

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight">Quick actions</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Jump straight into what you need.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleActions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.href}
              to={action.href}
              className="group rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
            >
              <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon size={21} />
              </div>

              <h3 className="mt-4 font-bold">{action.title}</h3>

              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {action.description}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
