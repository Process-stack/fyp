import type { ReactNode } from "react";
import "./auth.css";

function Paper({ className }: { className: string }) {
  const section = ["w32", "w96", "w88", "w72"];
  return (
    <div className={`paper ${className}`} aria-hidden="true">
      {["w58", "w40", ...section, ...section, ...section].map((w, i) => (
        <span key={i} className={w} />
      ))}
    </div>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <main className="auth-main">
        <strong className="brand">ResumeLens</strong>
        <div className="auth-box">{children}</div>
      </main>
      <aside className="preview">
        <Paper className="p1" />
        <Paper className="p2" />
        <Paper className="p3" />
        <Paper className="p4" />
        <h2>See why your resume scored the way it did.</h2>
        <div className="card">
          <div className="score">
            <strong>Example resume check</strong>
            <b>72%</b>
          </div>
          <h3>Experience</h3>
          <p>Built <mark>REST APIs</mark> in <mark>Python</mark> for an internal reporting tool.</p>
          <p>Wrote <mark>SQL</mark> queries and reviewed code with a team of four.</p>
          <hr />
          <p><strong>Keywords:</strong> 3 found, Docker missing</p>
          <p><strong>Headings:</strong> readable by an ATS</p>
          <p><strong>Layout:</strong> spacing is uneven in one section</p>
        </div>
      </aside>
    </div>
  );
}
