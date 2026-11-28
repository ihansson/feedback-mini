import { useEffect, useState } from "react";
import { FeedbackWidget, type FeedbackFile } from "../src";
import { installMockApi } from "./mockApi";

const ENDPOINT = "/__demo/feedback";

export function App() {
  const [file, setFile] = useState<FeedbackFile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    installMockApi(ENDPOINT, setFile);
    setReady(true);
  }, []);

  return (
    <>
      <div className="demo-note" role="note">
        <strong>UI demo.</strong> Nothing is saved. In your project the widget only runs in
        development and writes to <code>feedback/feedback.json</code>.{" "}
        <a href="https://github.com/ihansson/feedback-mini">GitHub</a>
      </div>

      <div className="site">
        <header className="nav">
          <span className="logo">Launchpad</span>
          <nav>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
            <a href="#docs">Docs</a>
          </nav>
        </header>

        <section className="hero">
          <p className="kicker">For small teams</p>
          <h1 id="hero-title">Ship your next launch in a weekend</h1>
          <p className="sub">
            Landing pages, waitlists and changelogs from one tidy dashboard. No agency, no sprint
            planning.
          </p>
          <div className="actions">
            <button id="cta-primary" className="btn btn-primary" type="button">
              Start free
            </button>
            <button className="btn" type="button">
              See a demo
            </button>
          </div>
        </section>

        <section id="features" className="features">
          <article>
            <h2>Templates that convert</h2>
            <p>Start from layouts tested on thousands of launches.</p>
          </article>
          <article>
            <h2>Waitlists built in</h2>
            <p>Collect emails, referral counts and early-access invites.</p>
          </article>
          <article>
            <h2>One-click changelog</h2>
            <p>Publish updates from your commits without writing release notes twice.</p>
          </article>
        </section>
      </div>

      <aside className="json" aria-label="feedback.json preview">
        <div className="json-head">
          <code>feedback/feedback.json</code>
          <span>what your agent reads</span>
        </div>
        <pre>{file ? JSON.stringify(file, null, 2) : ""}</pre>
      </aside>

      {ready && (
        <FeedbackWidget endpoint={ENDPOINT} pollInterval={0} position="bottom-left" defaultOpen />
      )}
    </>
  );
}
