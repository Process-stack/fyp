import { useCallback, useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Search, Users } from "lucide-react";
import { fetchUsers, updateUserRole } from "../services/api";

const ROLES = ["user", "employee", "admin", "super_admin"];

const ROLE_LABELS = {
  user: "Job seeker",
  employee: "Employee",
  admin: "Administrator",
  super_admin: "Super admin"
};

// Mirrors REQUIRED_STAFF_FIELDS in server/models/User.js.
const STAFF_FIELDS = {
  employee: ["employeeId", "department", "jobTitle"],
  admin: ["employeeId", "department", "phone"],
  super_admin: ["employeeId", "phone"]
};

const FIELD_LABELS = {
  employeeId: "Employee ID",
  department: "Department",
  jobTitle: "Job title",
  phone: "Phone"
};

// Mirrors MANAGEABLE in server/controllers/userController.js.
const MANAGEABLE = {
  admin: ["user", "employee"],
  super_admin: ["user", "employee", "admin"]
};

export default function AdminPanel({ user }: { user: any }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [targetRole, setTargetRole] = useState("user");
  const [staffForm, setStaffForm] = useState({});
  const [invalidFields, setInvalidFields] = useState([]);
  const [saving, setSaving] = useState(false);

  const canManageRoles = user.role === "admin" || user.role === "super_admin";
  const manageable = MANAGEABLE[user.role] ?? [];

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setUsers(await fetchUsers());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function startEdit(target) {
    setError("");
    setNotice("");
    setInvalidFields([]);
    setEditingId(target._id);
    setTargetRole(target.role === "user" ? "employee" : target.role);
    setStaffForm({
      employeeId: target.staffProfile?.employeeId ?? "",
      department: target.staffProfile?.department ?? "",
      jobTitle: target.staffProfile?.jobTitle ?? "",
      phone: target.staffProfile?.phone ?? ""
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setInvalidFields([]);
    setError("");
  }

  function canEditRow(target) {
    // A role can only be changed if the target's current role is manageable.
    return canManageRoles && target._id !== user.id && manageable.includes(target.role);
  }

  async function handleRoleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setInvalidFields([]);

    if (!manageable.includes(targetRole)) {
      setError("You do not have permission to assign this role.");
      return;
    }

    const required = STAFF_FIELDS[targetRole] ?? [];
    const missing = required.filter((field) => !String(staffForm[field] ?? "").trim());
    if (missing.length) {
      setInvalidFields(missing);
      setError(`Required for ${ROLE_LABELS[targetRole]}: ${missing.map((f) => FIELD_LABELS[f]).join(", ")}.`);
      return;
    }

    const staffProfile = Object.fromEntries(
      required.map((field) => [field, String(staffForm[field]).trim()])
    );

    setSaving(true);
    try {
      await updateUserRole(editingId, { role: targetRole, staffProfile });
      setEditingId(null);
      setNotice("Role updated. This user must sign in again to receive new permissions.");
      await loadUsers();
    } catch (requestError) {
      const message =
        requestError instanceof Error ? requestError.message : "Could not update the role.";
      setError(message);
      if (/employee id/i.test(message)) setInvalidFields(["employeeId"]);
    } finally {
      setSaving(false);
    }
  }

  const visibleUsers = users.filter((candidate) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      `${candidate.firstName} ${candidate.lastName}`.toLowerCase().includes(term) ||
      candidate.email.toLowerCase().includes(term)
    );
  });

  return (
    <div className="profile-layout admin-layout admin-panel">
      <div className="result-card">
        <div className="section-title">
          <div>
            <span className="eyebrow">USER MANAGEMENT</span>
            <h2>Accounts &amp; roles</h2>
          </div>
          <span className="step-pill">{users.length} visible</span>
        </div>
        <p className="muted-copy">
          {canManageRoles
            ? "Assign staff roles and their required details. Role changes revoke the user's active session so new permissions apply on the next login."
            : "You can view job-seeker accounts. Only administrators can change roles."}
        </p>

        <div className="admin-search">
          <Search size={15} />
          <input
            type="search"
            value={search}
            placeholder="Search by name or email"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && (
          <p className="profile-success" role="status">
            <CheckCircle2 size={14} /> {notice}
          </p>
        )}

        {loading ? (
          <p className="muted-copy">Loading accounts…</p>
        ) : visibleUsers.length === 0 ? (
          <div className="history-empty">
            <Users size={16} /> <span>No matching accounts found.</span>
          </div>
        ) : (
          <div className="admin-list">
            {visibleUsers.map((target) => (
              <article className="admin-row" key={target._id}>
                <div className="admin-row-main">
                  <div>
                    <strong>{target.firstName} {target.lastName}</strong>
                    <span>{target.email}</span>
                    {target.staffProfile?.employeeId && (
                      <small>ID: {target.staffProfile.employeeId}</small>
                    )}
                  </div>
                  <div className="admin-row-actions">
                    <span className={`step-pill ${target.role === "user" ? "" : "badge-good"}`}>
                      {ROLE_LABELS[target.role] ?? target.role}
                    </span>
                    {target._id === user.id && <span className="admin-self">You</span>}
                    {canEditRow(target) && editingId !== target._id && (
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => startEdit(target)}
                      >
                        Change role
                      </button>
                    )}
                  </div>
                </div>

                {editingId === target._id && (
                  <form className="admin-edit-form" onSubmit={handleRoleSubmit} noValidate>
                    <label className="field-label" htmlFor={`role-${target._id}`}>
                      <span>New role</span>
                    </label>
                    <select
                      id={`role-${target._id}`}
                      value={targetRole}
                      onChange={(event) => {
                        setTargetRole(event.target.value);
                        setInvalidFields([]);
                        setError("");
                      }}
                    >
                      {ROLES.filter((role) => manageable.includes(role)).map((role) => (
                        <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                      ))}
                    </select>

                    {targetRole !== "user" && (
                      <div className="admin-staff-fields">
                        {(STAFF_FIELDS[targetRole] ?? []).map((field) => (
                          <div key={field}>
                            <label className="field-label" htmlFor={`${field}-${target._id}`}>
                              <span>{FIELD_LABELS[field]}</span>
                            </label>
                            <input
                              id={`${field}-${target._id}`}
                              type="text"
                              value={staffForm[field] ?? ""}
                              maxLength={field === "employeeId" ? 30 : 80}
                              placeholder={field === "employeeId" ? "EMP001" : ""}
                              className={invalidFields.includes(field) ? "input-error" : undefined}
                              aria-invalid={invalidFields.includes(field)}
                              onChange={(event) => {
                                setStaffForm((current) => ({ ...current, [field]: event.target.value }));
                                setInvalidFields((current) => current.filter((item) => item !== field));
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="admin-edit-actions">
                      <button className="button button-primary" type="submit" disabled={saving}>
                        {saving ? "Saving…" : "Save role"}
                      </button>
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={cancelEdit}
                        disabled={saving}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
