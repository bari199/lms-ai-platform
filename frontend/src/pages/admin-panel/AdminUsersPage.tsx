import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import api from "@/services/api";

interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  roles: string[];
}

const AVAILABLE_ROLES = ["student", "instructor", "admin"] as const;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadUsers = useCallback(async (term = "") => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/admin/users", {
        params: term.trim() ? { search: term.trim() } : {},
      });

      if (!Array.isArray(response.data?.data)) {
        throw new Error("Unexpected users response.");
      }

      setUsers(response.data.data);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Failed to load users."
          : "Failed to load users.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function updateRole(
    userId: string,
    role: (typeof AVAILABLE_ROLES)[number],
    action: "assign" | "revoke",
  ) {
    if (busyId) return;

    setBusyId(userId);
    setError("");
    setMessage("");

    try {
      await api.put(`/admin/users/${userId}/role`, { role, action });
      setMessage(`Role ${action} successful.`);
      await loadUsers(search);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Role update failed."
          : "Role update failed.",
      );
    } finally {
      setBusyId("");
    }
  }

  async function suspendUser(userId: string) {
    if (busyId) return;

    const confirmed = window.confirm(
      "Are you sure you want to suspend this user?",
    );

    if (!confirmed) return;

    setBusyId(userId);
    setError("");
    setMessage("");

    try {
      await api.put(`/admin/users/${userId}/suspend`);
      setMessage("User suspended successfully.");
      await loadUsers(search);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "User suspension failed."
          : "User suspension failed.",
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="w-full min-w-0 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-lg font-bold tracking-tight sm:text-2xl">
          User Management
        </h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Search users, manage roles and suspend accounts.
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void loadUsers(search);
          }}
          placeholder="Search by name or email..."
          className="min-w-0 min-h-10 flex-1 rounded-lg border bg-background px-3 py-2 text-xs sm:px-4 sm:text-sm outline-none focus:ring-2 focus:ring-primary"
        />

        <button
          type="button"
          onClick={() => void loadUsers(search)}
          disabled={loading}
          className="min-h-10 w-full rounded-lg bg-primary px-4 py-2 text-xs font-medium sm:w-auto sm:px-5 sm:text-sm text-primary-foreground disabled:opacity-50"
        >
          Search
        </button>
      </div>

      {message && (
        <p role="status" className="text-sm text-green-600">
          {message}
        </p>
      )}

      {error && (
        <div role="alert" className="text-sm text-destructive">
          {error}
          <button
            type="button"
            onClick={() => void loadUsers(search)}
            className="ml-3 underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border bg-card p-5 text-center text-sm text-muted-foreground">
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            No users found.
          </div>
        ) : (
          users.map((user) => (
            <article
              key={user.id}
              className="min-w-0 rounded-xl border bg-card p-3 shadow-sm"
            >
              <div className="flex min-w-0 items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">
                    {user.full_name}
                  </p>
                  <p className="mt-0.5 break-all text-[11px] text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-medium ${
                    user.is_active
                      ? "bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-300"
                      : "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-300"
                  }`}
                >
                  {user.is_active ? "Active" : "Suspended"}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                {user.roles.map((role) => (
                  <span
                    key={role}
                    className="rounded-full bg-muted px-2 py-1 text-[10px]"
                  >
                    {role}
                  </span>
                ))}
              </div>

              <p className="mt-2 text-[10px] text-muted-foreground">
                Joined {new Date(user.created_at).toLocaleDateString()}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {AVAILABLE_ROLES.map((role) => {
                  const hasRole = user.roles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      disabled={Boolean(busyId) || !user.is_active}
                      onClick={() =>
                        void updateRole(
                          user.id,
                          role,
                          hasRole ? "revoke" : "assign",
                        )
                      }
                      className="min-h-9 rounded-lg border px-2 py-1.5 text-[10px] font-medium disabled:opacity-40"
                    >
                      {hasRole ? `Remove ${role}` : `Add ${role}`}
                    </button>
                  );
                })}
                {user.is_active && (
                  <button
                    type="button"
                    disabled={Boolean(busyId)}
                    onClick={() => void suspendUser(user.id)}
                    className="col-span-2 min-h-9 rounded-lg border border-red-300 px-2 py-1.5 text-[10px] font-medium text-red-600 disabled:opacity-40"
                  >
                    Suspend user
                  </button>
                )}
              </div>
              {busyId === user.id && (
                <p className="mt-2 text-[10px] text-muted-foreground">
                  Updating...
                </p>
              )}
            </article>
          ))
        )}
      </div>

      <div className="hidden overflow-x-auto rounded-xl border bg-card md:block">
        <table className="w-full min-w-[850px] text-left text-xs lg:text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Roles</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No users found.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="border-b last:border-0">
                  <td className="px-4 py-4">
                    <p className="font-medium">{user.full_name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {user.roles.map((role) => (
                        <span
                          key={role}
                          className="rounded-full bg-muted px-2 py-1 text-xs"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={
                        user.is_active ? "text-green-600" : "text-red-600"
                      }
                    >
                      {user.is_active ? "Active" : "Suspended"}
                    </span>
                  </td>

                  <td className="px-4 py-4 text-muted-foreground">
                    {new Date(user.created_at).toLocaleDateString()}
                  </td>

                  <td className="space-y-2 px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      {AVAILABLE_ROLES.map((role) => {
                        const hasRole = user.roles.includes(role);

                        return (
                          <button
                            key={role}
                            type="button"
                            disabled={Boolean(busyId) || !user.is_active}
                            onClick={() =>
                              void updateRole(
                                user.id,
                                role,
                                hasRole ? "revoke" : "assign",
                              )
                            }
                            className="rounded-md border px-2 py-1 text-xs disabled:opacity-40"
                          >
                            {hasRole ? `Remove ${role}` : `Add ${role}`}
                          </button>
                        );
                      })}
                    </div>

                    {user.is_active && (
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => void suspendUser(user.id)}
                        className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-600 disabled:opacity-40"
                      >
                        Suspend user
                      </button>
                    )}

                    {busyId === user.id && (
                      <p className="text-xs text-muted-foreground">
                        Updating...
                      </p>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-muted-foreground">
        Total users displayed: {users.length}
      </p>
    </section>
  );
}
