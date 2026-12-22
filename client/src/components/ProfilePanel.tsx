import { useState, type FormEvent } from "react";
import { CheckCircle2, UserRound } from "lucide-react";
import { updateMyProfile } from "../services/api";

const EXPERIENCE_LEVELS = [
  ["student", "Student"],
  ["entry", "Entry level"],
  ["mid", "Mid level"],
  ["senior", "Senior"]
];

export default function ProfilePanel({
  user,
  onProfileUpdated
}: {
  user: any;
  onProfileUpdated?: (updated: any) => void;
}) {
  const isJobSeeker = user.role === "user";
  const section = isJobSeeker ? user.profile : user.staffProfile;

  const [form, setForm] = useState({
    phone: section?.phone ?? "",
    currentJobTitle: section?.currentJobTitle ?? "",
    experienceLevel: section?.experienceLevel ?? "",
    targetJobTitle: section?.targetJobTitle ?? "",
    skills: Array.isArray(section?.skills) ? section.skills.join(", ") : "",
    workEmail: section?.workEmail ?? ""
  });
  const [error, setError] = useState("");
  const [invalidFields, setInvalidFields] = useState([]);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setInvalidFields((current) => current.filter((field) => field !== name));
    setNotice("");
  }

  function isInvalid(name) {
    return invalidFields.includes(name);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setInvalidFields([]);

    const skillsList = isJobSeeker
      ? form.skills.split(",").map((item) => item.trim()).filter(Boolean)
      : [];

    if (isJobSeeker) {
      if (skillsList.length > 30) {
        setError("You can list at most 30 skills.");
        setInvalidFields(["skills"]);
        return;
      }
      if (skillsList.some((skill) => skill.length > 40)) {
        setError("Each skill must be 40 characters or fewer.");
        setInvalidFields(["skills"]);
        return;
      }
    } else if (form.workEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.workEmail.trim())) {
      setError("Enter a valid work email address.");
      setInvalidFields(["workEmail"]);
      return;
    }

    const payload = isJobSeeker
      ? {
          phone: form.phone.trim(),
          currentJobTitle: form.currentJobTitle.trim(),
          targetJobTitle: form.targetJobTitle.trim(),
          skills: skillsList,
          ...(form.experienceLevel ? { experienceLevel: form.experienceLevel } : {})
        }
      : {
          phone: form.phone.trim(),
          workEmail: form.workEmail.trim()
        };

    setSaving(true);
    try {
      const updated = await updateMyProfile(payload);
      setNotice("Your profile has been saved.");
      onProfileUpdated?.(updated);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  const roleLabels = {
    user: "Job seeker",
    employee: "Employee",
    admin: "Administrator",
    super_admin: "Super administrator"
  };

  return (
    <div className="profile-layout">
      <div className="result-card profile-summary">
        <div className="profile-avatar"><UserRound size={24} /></div>
        <div>
          <span className="eyebrow">ACCOUNT</span>
          <h2>{user.firstName} {user.lastName}</h2>
          <p>{user.email}</p>
          <div className="profile-badges">
            <span className="step-pill">{roleLabels[user.role] ?? user.role}</span>
            <span className={`step-pill ${user.isVerified ? "badge-good" : "badge-warn"}`}>
              {user.isVerified ? "Verified" : "Pending verification"}
            </span>
          </div>
        </div>
      </div>

      <div className="result-card profile-form-card">
        <div className="section-title">
          <div>
            <span className="eyebrow">MY PROFILE</span>
            <h2>{isJobSeeker ? "Job-seeker details" : "Staff contact details"}</h2>
          </div>
        </div>
        <p className="muted-copy">
          {isJobSeeker
            ? "These details describe your background and are editable only by you."
            : "Staff accounts can maintain their work contact information here."}
        </p>

        <form onSubmit={handleSubmit} noValidate>
          {isJobSeeker ? (
            <div className="profile-grid">
              <label className="field-label" htmlFor="profile-phone">
                <span>Phone</span>
              </label>
              <input
                id="profile-phone"
                type="text"
                value={form.phone}
                maxLength={20}
                placeholder="9800000000"
                className={isInvalid("phone") ? "input-error" : undefined}
                aria-invalid={isInvalid("phone")}
                onChange={(event) => setField("phone", event.target.value)}
              />

              <label className="field-label" htmlFor="profile-current-title">
                <span>Current job title</span>
              </label>
              <input
                id="profile-current-title"
                type="text"
                value={form.currentJobTitle}
                maxLength={80}
                placeholder="Software Engineer"
                className={isInvalid("currentJobTitle") ? "input-error" : undefined}
                aria-invalid={isInvalid("currentJobTitle")}
                onChange={(event) => setField("currentJobTitle", event.target.value)}
              />

              <label className="field-label" htmlFor="profile-experience">
                <span>Experience level</span>
              </label>
              <select
                id="profile-experience"
                value={form.experienceLevel}
                onChange={(event) => setField("experienceLevel", event.target.value)}
              >
                <option value="">Select level</option>
                {EXPERIENCE_LEVELS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>

              <label className="field-label" htmlFor="profile-target-title">
                <span>Target job title</span>
              </label>
              <input
                id="profile-target-title"
                type="text"
                value={form.targetJobTitle}
                maxLength={80}
                placeholder="Backend Developer"
                className={isInvalid("targetJobTitle") ? "input-error" : undefined}
                aria-invalid={isInvalid("targetJobTitle")}
                onChange={(event) => setField("targetJobTitle", event.target.value)}
              />

              <label className="field-label" htmlFor="profile-skills">
                <span>Skills</span>
                <span className="character-count">Comma separated · max 30</span>
              </label>
              <input
                id="profile-skills"
                type="text"
                value={form.skills}
                placeholder="Python, SQL, React, Docker"
                className={isInvalid("skills") ? "input-error" : undefined}
                aria-invalid={isInvalid("skills")}
                onChange={(event) => setField("skills", event.target.value)}
              />
            </div>
          ) : (
            <div className="profile-grid">
              <label className="field-label" htmlFor="profile-work-email">
                <span>Work email</span>
              </label>
              <input
                id="profile-work-email"
                type="email"
                value={form.workEmail}
                maxLength={254}
                placeholder="name@company.com"
                className={isInvalid("workEmail") ? "input-error" : undefined}
                aria-invalid={isInvalid("workEmail")}
                onChange={(event) => setField("workEmail", event.target.value)}
              />

              <label className="field-label" htmlFor="profile-phone">
                <span>Phone</span>
              </label>
              <input
                id="profile-phone"
                type="text"
                value={form.phone}
                maxLength={20}
                placeholder="9800000000"
                className={isInvalid("phone") ? "input-error" : undefined}
                aria-invalid={isInvalid("phone")}
                onChange={(event) => setField("phone", event.target.value)}
              />
            </div>
          )}

          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && (
            <p className="profile-success" role="status">
              <CheckCircle2 size={14} /> {notice}
            </p>
          )}
          <button className="button button-primary analyze-button" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
