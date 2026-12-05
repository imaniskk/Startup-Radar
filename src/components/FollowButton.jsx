import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../lib/api";

export default function FollowButton({ profileId, token, ownProfile = false }) {
  const [counts, setCounts] = useState(null);
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setCounts(null);
    setFollowing(false);
    const requests = [
      apiRequest(`/profiles/${encodeURIComponent(profileId)}/follow-counts`, { signal: controller.signal }),
      token
        ? apiRequest(`/account/follows/${encodeURIComponent(profileId)}`, { token, signal: controller.signal })
        : Promise.resolve({ following: false }),
    ];
    Promise.all(requests)
      .then(([nextCounts, status]) => {
        setCounts(nextCounts);
        setFollowing(status.following);
      })
      .catch((failure) => {
        if (failure.name !== "AbortError") setError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [profileId, token, attempt]);

  async function toggleFollow() {
    if (!token || busy) return;
    setBusy(true);
    setError("");
    try {
      const wasFollowing = following;
      const result = await apiRequest(`/account/follows/${encodeURIComponent(profileId)}`, {
        token,
        method: wasFollowing ? "DELETE" : "PUT",
      });
      setFollowing(result.following);
      const [nextCounts, nextStatus] = await Promise.all([
        apiRequest(`/profiles/${encodeURIComponent(profileId)}/follow-counts`),
        apiRequest(`/account/follows/${encodeURIComponent(profileId)}`, { token }),
      ]);
      setCounts(nextCounts);
      setFollowing(nextStatus.following);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="profile-follow" aria-label="Profile follows">
      {loading ? <p role="status">Loading follow details…</p> : error && !counts ? (
        <div role="alert"><p>{error}</p><button type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button></div>
      ) : (
        <>
          <p className="profile-follow-counts">
            <span><strong>{counts?.followers_count ?? 0}</strong> followers</span>
            <span><strong>{counts?.following_count ?? 0}</strong> following</span>
          </p>
          {!ownProfile && (token ? (
            <button className="follow-button" type="button" onClick={toggleFollow} disabled={busy} aria-pressed={following}>
              {busy ? "Saving…" : following ? "Following · Unfollow" : "Follow"}
            </button>
          ) : <Link className="follow-button follow-login" to="/login">Log in to follow</Link>)}
          {error && <p className="follow-error" role="alert">{error}</p>}
        </>
      )}
    </div>
  );
}
