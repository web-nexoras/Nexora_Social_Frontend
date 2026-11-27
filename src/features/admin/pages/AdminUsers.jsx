import React, { useEffect, useRef, useState } from "react";
import { usersApi } from "@features/friends";
import { useAuth } from "@features/auth/context/AuthContext";
import { useToast } from "@shared";
import { FiCheck, FiX } from "react-icons/fi";
import { Skeleton } from "@shared";

export default function AdminUsers() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [filter, setFilter] = useState("all");
  const loadSequence = useRef(0);

  const load = async () => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    try {
      const params = {};
      if (filter === "active") params.status = "active";
      if (filter === "inactive") params.status = "inactive";
      if (filter === "verified") params.verified = "true";
      if (filter === "unverified") params.verified = "false";
      const res = await usersApi.list(params);
      if (sequence === loadSequence.current) setUsers(res.data?.users || []);
    } catch (e) {
      if (sequence === loadSequence.current) {
        const err = e?.response?.data?.message || "Could not load users";
        setMsg(err);
        showToast(err, "error");
      }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  };

  useEffect(() => {
    load();
    return () => {
      loadSequence.current += 1;
    };
  }, [filter]);

  const toggle = async (id) => {
    try {
      await usersApi.toggle(id);
      setMsg("Status updated");
      showToast("User status updated", "info");
      load();
    } catch (e) {
      const err = e?.response?.data?.message || "Failed to toggle status";
      setMsg(err);
      showToast(err, "error");
    }
  };

  const removeUser = async (u) => {
    if (
      !window.confirm(
        `Delete "${u.fullname}" (${u.email}) permanently? They will be logged out immediately and can sign up again with this email.`
      )
    ) {
      return;
    }
    try {
      await usersApi.remove(u._id);
      setMsg("User deleted");
      showToast("User deleted successfully", "success");
      setUsers((prev) => prev.filter((item) => item._id !== u._id));
    } catch (e) {
      const err = e?.response?.data?.message || "Failed to delete user";
      setMsg(err);
      showToast(err, "error");
    }
  };

  if (user?.role !== "admin") {
    return <p className="text-center mt-10 text-red-500">Admin access required</p>;
  }

  return (
    <div className="mt-6">
      <h1 className="text-3xl font-bold text-brand mb-6">Admin Users</h1>
      {msg && <p className="text-sm text-brand mb-4">{msg}</p>}

      <div className="flex gap-2 mb-4 flex-wrap">
        {["all", "active", "inactive", "verified", "unverified"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition ${
              filter === f ? "bg-brand text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Email</th>
              <th className="text-left px-4 py-3">Role</th>
              <th className="text-left px-4 py-3">Verification</th>
              <th className="text-left px-4 py-3">Active</th>
              <th className="text-left px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const verified = Boolean(u.isVerified);
              const statusCls = verified
                ? "bg-brand text-white"
                : "bg-amber-100 text-amber-800";
              return (
                <tr key={u._id} className="border-t">
                  <td className="px-4 py-3">{u.fullname}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">{u.role}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${statusCls}`}>
                      {verified ? "Verified" : "Unverified"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.isActive ? (
                      <FiCheck className="text-green-600 inline" aria-label="Active" />
                    ) : (
                      <FiX className="text-red-500 inline" aria-label="Inactive" />
                    )}
                  </td>
                  <td className="px-4 py-3 flex gap-2 flex-wrap">
                    <button
                      onClick={() => toggle(u._id)}
                      disabled={u._id === user?._id}
                      className="text-xs px-2 py-1 rounded bg-slate-500 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                      title={u._id === user?._id ? "You cannot deactivate your own account" : ""}
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      onClick={() => removeUser(u)}
                      disabled={u._id === user?._id}
                      className="text-xs px-2 py-1 rounded bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={u._id === user?._id ? "You cannot delete your own account" : "Delete user"}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {loading && users.length === 0 && (
          <div className="space-y-2 p-4"><Skeleton className="h-10 w-full" count={6} /></div>
        )}
        {!loading && users.length === 0 && <p className="text-center text-slate-500 py-6">No users found</p>}
      </div>
    </div>
  );
}
