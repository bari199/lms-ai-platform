import { createBrowserRouter } from "react-router";
import App from "../App";
import MainLayout from "../layouts/MainLayout";

// Public pages
import CourseCatalogPage from "../pages/course-catalog/CourseCatalogPage";

// Dashboard pages
import DashboardPage from "../pages/dashboard/DashboardPage";
import DashboardLayout from "../layouts/DashboardLayout";
import MyCoursesPage from "../pages/dashboard/MyCoursesPage";

// Authentication pages
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";

// Instructor pages
import CreateCoursePage from "../pages/instructor/CreateCoursePage";
import InstructorCoursesPage from "../pages/instructor/InstructorCoursesPage";
import CourseContentManagerPage from "../pages/instructor/CourseContentManagerPage";
import AssignmentManagementPage from "../pages/instructor/AssignmentManagementPage";
import InstructorQuizManagementPage from "../pages/instructor/InstructorQuizManagementPage";

// Admin pages
import AdminCoursesPage from "../pages/admin-panel/AdminCoursesPage";
import AdminOverviewPage from "../pages/admin-panel/AdminOverviewPage";
import AdminUsersPage from "../pages/admin-panel/AdminUsersPage";
import AdminModerationPage from "../pages/admin-panel/AdminModerationPage";

// Learning page
import LectureLearningPage from "../pages/course-learning/LectureLearningPage";

// Quiz pages
import QuizAttemptPage from "../pages/quizzes/QuizAttemptPage";
import QuizResultPage from "../pages/quizzes/QuizResultPage";

// Payment pages
import PaymentSuccessPage from "../pages/payments/PaymentSuccessPage";

export const router = createBrowserRouter([
  // Main application layout
  {
    element: <MainLayout />,
    children: [
      {
        path: "/",
        element: <App />,
      },
      {
        path: "/courses",
        element: <CourseCatalogPage />,
      },

      // Dashboard, Instructor and Admin routes
      // All these pages share DashboardLayout
      {
        element: <DashboardLayout />,
        children: [
          // Student Dashboard
          {
            path: "/dashboard",
            element: <DashboardPage />,
          },

          // Instructor routes
          {
            path: "/instructor/courses/new",
            element: <CreateCoursePage />,
          },
          {
            path: "/instructor/courses",
            element: <InstructorCoursesPage />,
          },
          {
            path: "/instructor/courses/:id/assignments",
            element: <AssignmentManagementPage />,
          },
          {
            path: "/instructor/courses/:id/quizzes",
            element: <InstructorQuizManagementPage />,
          },
          {
            path: "/instructor/courses/:id/content",
            element: <CourseContentManagerPage />,
          },

          // Admin routes
          {
            path: "/admin/overview",
            element: <AdminOverviewPage />,
          },
          {
            path: "/admin/courses",
            element: <AdminCoursesPage />,
          },
          {
            path: "/admin/users",
            element: <AdminUsersPage />,
          },
          {
            path: "/admin/moderation",
            element: <AdminModerationPage />,
          },
        ],
      },

      // Student courses
      {
        path: "/my-courses",
        element: <MyCoursesPage />,
      },

      // Quiz routes
      {
        path: "/quizzes/:id/attempt",
        element: <QuizAttemptPage />,
      },
      {
        path: "/quizzes/attempts/:attemptId/results",
        element: <QuizResultPage />,
      },

      // Payment route
      {
        path: "/payment/success",
        element: <PaymentSuccessPage />,
      },

      // Dedicated learning experience
      {
        path: "/courses/:id/learn",
        element: <LectureLearningPage />,
      },
    ],
  },

  // Authentication pages remain outside MainLayout
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
  },
]);
