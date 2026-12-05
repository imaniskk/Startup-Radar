import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { apiRequest } from "../lib/api";
import "./StartupPage.css";
import "./ProfilePage.css";
import founderAvatar from "../assets/applicant-creature-avatar.png"
import useSavedStartups from "../auth/useSavedStartups";

function safeHttpsUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export default function StartupPage() {
  const { startupId } = useParams();
  const { user, session } = useAuth();
  const isFounder = user?.user_metadata?.account_type === "founder";
  const [startup, setStartup] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [openings, setOpenings] = useState([]);

  const { savedStartups, savedLoading, savingId, toggleSaved, savedError } = useSavedStartups(session);
  const isSaved = savedStartups.includes(startupId);

  const navigate = useNavigate();

  function goBack() {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  }

  useEffect(() => {
    const controller = new AbortController();
    setStartup(null);
    setError("");
    setIsOwner(false);

    apiRequest(`/startups/${encodeURIComponent(startupId)}`, { signal: controller.signal })
      .then((data) => {
        setStartup(data);
        // If this user is a founder, see whether this company is on their profile.
        if (!user?.id || user.user_metadata?.account_type !== "founder") return data;
        return apiRequest(`/founders/${encodeURIComponent(user.id)}`, {
          token: session?.access_token,
          signal: controller.signal,
        }).then((profile) => {
          const owned = (profile.startups ?? []).some((s) => s.startup_id === data.startup_id);
          setIsOwner(owned);
          return data;
        }).catch(() => data);
      })
      .catch((failure) => {
        if (failure.name !== "AbortError") setError(failure.message);
      });

    apiRequest(`/startups/${encodeURIComponent(startupId)}/openings`,  {
      signal: controller.signal,
    })
      .then(setOpenings)
      .catch((failure) => {
        if (failure.name !== "AbortError") setError(failure.message);
      });

    return () => controller.abort();
  }, [startupId, attempt, user?.id, user?.user_metadata?.account_type, session?.access_token]);

  const industries = (startup?.startup_industry ?? [])
    .map((row) => row.industry?.name)
    .filter(Boolean);
  const founders = (startup?.startup_founder ?? [])
    .map((row) => row.user)
    .filter(Boolean);
  const website = safeHttpsUrl(startup?.website);
  const postJobTo = startup
    ? `/founder/jobs?startup=${encodeURIComponent(startup.startup_id)}`
    : "/founder/jobs";
  const openRoles = openings.filter((role) => role.status === "open");
  const pastRoles = openings.filter((role) => role.status !== "open");

  return (
    <main className="startup-page">
      <button type="button" className="startup-back" onClick={goBack}>
        ← Back
      </button>
      {error ? (
        <div role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </div>
      ) : !startup ? (
        <p role="status">Loading startup...</p>
      ) : (
        <>
        <header className="startup-hero">
          <div className="startup-hero-main">
            <p className="startup-eyebrow">Startup</p>
            <h1>{startup.name}</h1>
            <div className="startup-meta-row">
              {startup.location ? (
                <span className="startup-meta-chip">
                  <span aria-hidden="true">📍</span>
                  {startup.location}
                </span>
              ) : null}
              {startup.funding_round ? (
                <span className="startup-meta-chip">
                  <span aria-hidden="true">🚀</span>
                  {startup.funding_round}
                </span>
              ) : null}
              {!startup.location && !startup.funding_round && (
                <p className="startup-meta">Location and funding not listed yet.</p>
              )}
            </div>
            {user && !isOwner && (
              <div className="startup-actions">
                <button
                  type="button"
                  className={`account-button ${isSaved ? "account-button-primary" : "account-button-secondary"}`}
                  disabled={savedLoading || savingId !== null}
                  onClick={() => toggleSaved(startup.startup_id)}
                  aria-pressed={isSaved}
                >
                  {savingId === startup.startup_id
                    ? "Saving…"
                    : isSaved
                      ? "♥ Saved"
                      : "♡ Save startup"}
                </button>
              </div>
            )}
            {!user && (
              <p className="startup-meta">
                <Link to="/login">Log in</Link> to save this startup.
              </p>
            )}
            {savedError && <p role="alert">{savedError}</p>}
            {isOwner && (
              <div className="startup-actions">
                <Link className="account-button account-button-primary" to={postJobTo}>
                  Post a job
                </Link>
                <Link className="account-button account-button-secondary" to={`/founder/startups/${startup.startup_id}/edit`}>
                  Manage startup
                </Link>
              </div>
            )}
          </div>
        </header>
      
        <div className="startup-layout">
          <div className="startup-main">
            <section className="startup-block">
              <h2>About</h2>
              <p>{startup.description || "No description yet."}</p>
            </section>
      
            <section className="startup-block">
              <h2>Founders</h2>
              {founders.length === 0 ? (
                <p className="startup-placeholder">No founders listed.</p>
              ) : (
                <div className="startup-team">
                  {founders.map((f) => (
                    <Link key={f.user_id} to={`/founders/${f.user_id}`} className="startup-person">
                      <span className="startup-person-avatar" aria-hidden="true">
                      <span className="startup-person-avatar" aria-hidden="true">
                        <img
                          src={founderAvatar}
                          alt=""
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                            e.currentTarget.nextSibling.hidden = false;
                          }}
                        />
                        <span className="startup-person-initial" hidden>
                          {(f.name || "?").trim().charAt(0).toUpperCase()}
                        </span>
                      </span>
                      </span>
                      <span className="startup-person-name">{f.name || "Founder"}</span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
      
            <section className="startup-block">
              <h2>Open roles</h2>
              {openRoles.length === 0 ? (
                <p className="startup-placeholder">No open roles yet.</p>
              ) : (
                <ul className="startup-role-list">
                  {openRoles.map((role) => (
                    <li key={role.opening_id}>
                      <Link className="startup-role" to={`/jobs/${role.opening_id}`}>
                        <span className="startup-role-title">{role.title}</span>
                        <span className="startup-role-meta">
                        {[
                          role.location,
                          role.application_deadline && `Apply by ${new Date(role.application_deadline).toLocaleDateString()}`,
                        ].filter(Boolean).join(" · ")}
                      </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
      
            <section className="startup-block startup-block-last">
              <h2>Past roles</h2>
              {pastRoles.length === 0 ? (
                <p className="startup-placeholder">No past roles yet.</p>
              ): (
                <ul className="startup-role-list">
                  {pastRoles.map((role) => (
                    <li key={role.opening_id} className="startup-role startup-role-past">
                      <span className="startup-role-title">{role.title}</span>
                      <span className="startup-role-meta">Closed</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
      
          <aside className="startup-rail" aria-label="Company details">
            {website && (
              <div className="startup-rail-item">
                <h3>Website</h3>
                <a href={website} target="_blank" rel="noreferrer">Visit site ↗</a>
              </div>
            )}
            {startup.location && (
              <div className="startup-rail-item">
                <h3>Location</h3>
                <p>{startup.location}</p>
              </div>
            )}
            {startup.funding_round && (
              <div className="startup-rail-item">
                <h3>Funding</h3>
                <p>{startup.funding_round}</p>
              </div>
            )}
            {industries.length > 0 && (
              <div className="startup-rail-item">
                <h3>Industries</h3>
                <div className="startup-tags">
                  {industries.map((name) => <span key={name}>{name}</span>)}
                </div>
              </div>
            )}
          </aside>
        </div>
      </>
      )}
    </main>
  );
}