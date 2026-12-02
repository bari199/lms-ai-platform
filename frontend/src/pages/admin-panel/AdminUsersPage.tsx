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
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">User Management</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search users, manage roles and suspend accounts.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void loadUsers(search);
          }}
          placeholder="Search by name or email..."
          className="min-w-0 flex-1 rounded-lg border bg-background px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
        />

        <button
          type="button"
          onClick={() => void loadUsers(search)}
          disabled={loading}
          className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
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

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[850px] text-left text-sm">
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
