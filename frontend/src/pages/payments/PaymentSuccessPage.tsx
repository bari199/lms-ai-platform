import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";

import api from "@/services/api";

interface PaymentStatusResponse {
  success: boolean;
  data?: {
    paymentId: string;
    paymentStatus: string;
    courseId: string;
    courseTitle: string;
    enrolled: boolean;
  };
}

type PaymentState = "checking" | "success" | "failed" | "timeout";

export default function PaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const sessionId = searchParams.get("session_id");

  const [status, setStatus] = useState<PaymentState>("checking");
  const [message, setMessage] = useState("Verifying your payment...");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    async function verifyPayment() {
      if (!sessionId) {
        setStatus("failed");
        setMessage("Payment session ID is missing.");
        return;
      }

      try {
        const response = await api.get<PaymentStatusResponse>(
          `/payments/checkout-session/${encodeURIComponent(sessionId)}/status`,
        );

        if (!active) return;

        const result = response.data;

        if (!result.success || !result.data) {
          throw new Error("Unable to verify payment.");
        }

        const payment = result.data;

        if (
          payment.paymentStatus === "success" &&
          payment.enrolled &&
          payment.courseId
        ) {
          setStatus("success");
          setMessage(
            "Your payment was successful. Redirecting to your course...",
          );

          timeoutId = setTimeout(() => {
            if (active) {
              navigate(`/courses/${payment.courseId}/learn`, {
                replace: true,
              });
            }
          }, 2000);

          return;
        }

        if (["failed", "cancelled"].includes(payment.paymentStatus)) {
          setStatus("failed");
          setMessage("Your payment was not completed.");
          return;
        }

        if (attempt >= 29) {
          setStatus("timeout");
          setMessage(
            "Payment verification is taking longer than expected. Please check My Courses before trying again.",
          );
          return;
        }

        setMessage("Payment is being confirmed. Please wait...");
        timeoutId = setTimeout(() => {
          if (active) {
            setAttempt((previous) => previous + 1);
          }
        }, 2000);
      } catch (error) {
        console.error("Payment verification failed:", error);

        if (active) {
          setStatus("failed");
          setMessage(
            "We couldn't verify your payment right now. Please check My Courses before making another payment.",
          );
        }
      }
    }

    void verifyPayment();

    return () => {
      active = false;

      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [sessionId, attempt, navigate]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-12 text-foreground">
      <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        {status === "checking" && (
          <>
            <RefreshCw
              size={48}
              className="mx-auto animate-spin text-primary"
            />
            <h1 className="mt-6 text-2xl font-bold">Verifying your payment</h1>
            <p role="status" className="mt-3 text-sm text-muted-foreground">
              {message}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Please don't close this page.
            </p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle2 size={56} className="mx-auto text-green-600" />
            <h1 className="mt-6 text-2xl font-bold">Payment Successful!</h1>
            <p role="status" className="mt-3 text-sm text-muted-foreground">
              {message}
            </p>
          </>
        )}

        {(status === "failed" || status === "timeout") && (
          <>
            <XCircle size={56} className="mx-auto text-destructive" />
            <h1 className="mt-6 text-2xl font-bold">
              {status === "timeout"
                ? "Verification Pending"
                : "Payment Verification Failed"}
            </h1>

            <p role="alert" className="mt-3 text-sm text-muted-foreground">
              {message}
            </p>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/my-courses"
                className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                Check My Courses
              </Link>

              <Link
                to="/courses"
                className="rounded-xl border border-border px-5 py-3 text-sm font-semibold hover:bg-muted"
              >
                Browse Courses
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
