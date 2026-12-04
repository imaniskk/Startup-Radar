
import { Link, useOutletContext } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "../auth/AuthProvider";
import previewStartups from "../data/startups_seed.json";
import StartupJobs from "../components/StartupJobs";
import "./DiscoverPage.css";
import "./ProfilePage.css";

export default function DiscoverPage() {
  const { user, session } = useAuth();

  const [apiStartups, setApiStartups] = useState([]);
  const [usePreview, setUsePreview] = useState(false);
  const startups = usePreview ? previewStartups : apiStartups;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Recommendation states
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationError, setRecommendationError] = useState("");
  const [recommendationLoading, setRecommendationLoading] = useState(false);

  // Search states
  const [searchMode, setSearchMode] = useState("regular");
  const [semanticResults, setSemanticResults] = useState([]);
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState("");
  const [semanticSubmitted, setSemanticSubmitted] = useState(false);

  const {
    search,
    setSearch,
    selectedIndustry,
    setSelectedIndustry,
    selectedLocation,
    setSelectedLocation,
    selectedStage,
    setSelectedStage,
    savedStartups,
    toggleSaved,
    savedLoading,
    savedError,
    savingId,
    retrySaved,
    showSaved,
    setShowSaved,
  } = useOutletContext();

  // Format startup data
  function formatStartup(startup) {
    const industries = (startup.startup_industry ?? [])
      .map((row) => row.industry?.name)
      .filter(Boolean);

    return {
      ...startup,
      id: startup.startup_id ?? startup.id,
      is_demo: Boolean(startup.is_demo) || ((startup.name ?? "").startsWith("[DEMO] ") && (startup.description ?? "").startsWith("[DEMO] ")),
      funding_round:
        startup.funding_round ?? startup.seed_round ?? null,
      industries,
      industry: industries[0] ?? null,
    };
  }

  // Get startups from backend
  useEffect(() => {
    const controller = new AbortController();

    async function fetchStartups() {
      try {
        const response = await fetch(
          "http://127.0.0.1:8000/startups",
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch startups");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Expected a list of startups");
        }

        setApiStartups(data.map(formatStartup));
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error("Error loading startups:", err);
        setError(
          "Unable to load startups. Check that the backend is running."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchStartups();

    return () => controller.abort();
  }, []);

  // Get personalized recommendations
  useEffect(() => {
    const controller = new AbortController();

    setRecommendations([]);
    setRecommendationError("");
    setRecommendationLoading(false);

    if (!user || usePreview) {
      return;
    }

    if (!session?.access_token) {
      setRecommendationError("Unable to access your login session.");
      return;
    }

    async function fetchRecommendations() {
      setRecommendationLoading(true);

      try {
        const response = await fetch(
          "http://127.0.0.1:8000/recommendations",
          {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Failed to load recommendations");
        }

        const data = await response.json();

        setRecommendations(data.map(formatStartup));
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error("Recommendation error:", err);
        setRecommendationError(
          "Unable to load recommendations."
        );
      } finally {
        if (!controller.signal.aborted) {
          setRecommendationLoading(false);
        }
      }
    }

    fetchRecommendations();

    return () => controller.abort();
  }, [user, session?.access_token, usePreview]);

  // Switch between regular and semantic search
  function changeSearchMode(mode) {
    setSearchMode(mode);
    setSearch("");
    setSemanticResults([]);
    setSemanticError("");
    setSemanticSubmitted(false);
  }

  // Search startups using pgvector
  async function handleSemanticSearch() {
    if (!search.trim() || usePreview || semanticLoading) {
      return;
    }

    setSemanticLoading(true);
    setSemanticError("");
    setSemanticResults([]);
    setSemanticSubmitted(true);

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/semantic-search?query=${encodeURIComponent(search)}`
      );

      if (!response.ok) {
        throw new Error("Semantic search failed");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid search results");
      }

      setSemanticResults(data);
    } catch (err) {
      console.error("Semantic search error:", err);
      setSemanticError("Unable to complete semantic search.");
    } finally {
      setSemanticLoading(false);
    }
  }

  // Match semantic results with complete startup data
  const semanticStartups = semanticResults
    .map((result) => {
      const startup = apiStartups.find(
        (s) => s.id === result.startup_id
      );

      return startup;
    })
    .filter(Boolean);

  // Choose which startups to display
  const displayedStartups =
    searchMode === "semantic" &&
    semanticSubmitted &&
    !usePreview
      ? semanticStartups
      : startups;

  // Apply search and filters
  const filteredStartups = displayedStartups.filter((startup) => {
    const searchText = search.trim().toLowerCase();

    const searchableText = [
      startup.name,
      startup.description,
      ...(startup.industries ?? [startup.industry]),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      searchMode === "semantic" ||
      searchText.split(/\s+/).every(
        (word) => searchableText.includes(word)
      );

    const matchesIndustry =
      selectedIndustry === "All" ||
      (startup.industries ?? [startup.industry])
        .filter(Boolean)
        .includes(selectedIndustry);

    const matchesLocation =
      selectedLocation === "All" ||
      startup.location === selectedLocation;

    const matchesStage =
      selectedStage === "All" ||
      (startup.funding_round ?? "Not verified") === selectedStage;

    const matchesSaved =
      !showSaved || savedStartups.includes(startup.id);

    return (
      matchesSearch &&
      matchesIndustry &&
      matchesLocation &&
      matchesStage &&
      matchesSaved
    );
  });

  // Build filter options
  const industries = [
    ...new Set(
      startups
        .flatMap((s) => s.industries ?? [s.industry])
        .filter(Boolean)
    ),
  ].sort();

  const locations = [
    ...new Set(startups.map((s) => s.location).filter(Boolean)),
  ];

  const stages = [
    ...new Set(
      startups.map((s) => s.funding_round ?? "Not verified")
    ),
  ];

  // Style search mode buttons
  function searchModeStyle(mode) {
    return {
      padding: "10px 22px",
      border: "1px solid #ec4899",
      borderRadius: "8px",
      backgroundColor:
        searchMode === mode ? "#ec4899" : "#fff0f6",
      color:
        searchMode === mode ? "white" : "#be185d",
      fontWeight: "600",
      fontSize: "14px",
      cursor: semanticLoading ? "default" : "pointer",
    };
  }

  // Display a startup card
  function renderStartupCard(startup, preview = false) {
    const isSaved = savedStartups.includes(startup.id);
    const updatedAt = typeof startup.last_updated === "string"
      ? new Date(startup.last_updated)
      : null;

    const cardContent = (
      <>
        <div className="startup-card-header">
          <h2 className="startup-name">{startup.name}</h2>
          <span className="startup-flower">🌸</span>
        </div>

        <p className="startup-description">
          {startup.description}
        </p>

        {startup.is_demo && <p className="demo-badge">Demo startup · Fictional jobs</p>}

        <div className="interest-tags">
          {(startup.industries ?? [startup.industry])
            .filter(Boolean)
            .map((name) => (
              <span key={name} className="startup-industry">
                {name}
              </span>
            ))}
        </div>

        <p>📍 {startup.location}</p>

        <p>
          🚀 Funding Stage:{" "}
          {startup.funding_round ?? "Not verified"}
        </p>

        <p className="startup-updated">
          Startup record updated:{" "}
          {updatedAt && !Number.isNaN(updatedAt.getTime()) ? (
            <time dateTime={updatedAt.toISOString()}>
              {updatedAt.toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "UTC",
              })}{" "}UTC
            </time>
          ) : "Not available"}
        </p>

        {startup.match_score > 0 && (
          <p>♡ Matches your profile</p>
        )}
      </>
    );

    return (
      <div key={startup.id} className="startup-card">
        {preview ? (
          <div className="startup-card-body">
            {cardContent}
          </div>
        ) : (
          <Link
            to={`/startups/${startup.id}`}
            className="startup-card-body startup-card-link"
          >
            {cardContent}
          </Link>
        )}

        <div className="startup-card-actions">
          <button
            type="button"
            onClick={() => toggleSaved(startup.id)}
            disabled={
              !user ||
              preview ||
              savedLoading ||
              savingId !== null
            }
            className={`save-startup${isSaved ? " is-saved" : ""}`}
            aria-pressed={isSaved}
          >
            {preview
              ? "Preview only"
              : savingId === startup.id
              ? "Saving…"
              : isSaved
              ? "♥ Saved!"
              : "♡ Save Startup"}
          </button>
          {!preview && (
            <StartupJobs startupId={startup.id} startupName={startup.name} isDemo={Boolean(startup.is_demo)} />
          )}
        </div>
      </div>
    );
  }

  return (
    <main className="discover-page">
      <header className="discover-header">
        <h1 className="discover-title">
          Discover Startups ♡
        </h1>

        <p className="discover-subtitle">
          Find startups that match your interests!
        </p>
      </header>

      <div className="search-panel">
        <label>
          <input
            type="checkbox"
            checked={usePreview}
            disabled={semanticLoading}
            onChange={(event) => {
              setUsePreview(event.target.checked);
              setSelectedIndustry("All");
              setSelectedLocation("All");
              setSelectedStage("All");
              changeSearchMode("regular");
            }}
          />{" "}
          Use local YC preview data
        </label>

        <p className="discover-subtitle">
          {usePreview
            ? "Preview: 50 real YC startups retrieved November 9, 2026. Funding is unverified."
            : "Showing startup data from the team backend."}
        </p>
      </div>

      {/* Personalized recommendations */}
      {!usePreview && !showSaved && (
        <section className="search-panel">
          <h2 className="search-panel-title">
            Recommended for You ♡
          </h2>

          <p className="discover-subtitle">
            Discover startups based on your industry
            interests and profile location.
          </p>

          {!user && (
            <p className="login-message">
              <Link to="/login">Log in</Link> to see
              personalized recommendations.
            </p>
          )}

          {user && recommendationLoading && (
            <p>Finding startups that match your profile...</p>
          )}

          {user && recommendationError && (
            <p role="alert">{recommendationError}</p>
          )}

          {user &&
            !recommendationLoading &&
            !recommendationError &&
            recommendations.length === 0 && (
              <p>
                No recommendations yet. Update your profile
                and industry interests to find matching startups.
              </p>
            )}

          {user && recommendations.length > 0 && (
            <div className="startup-grid">
              {recommendations.map((startup) =>
                renderStartupCard(startup)
              )}
            </div>
          )}
        </section>
      )}

      {/* Search and filter section */}
      <div className="search-panel">
        <h2 className="search-panel-title">
          Find Your Perfect Match
        </h2>

        {/* Search mode buttons */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginTop: "15px",
            marginBottom: "12px",
          }}
        >
          <button
            type="button"
            style={searchModeStyle("regular")}
            disabled={semanticLoading}
            aria-pressed={searchMode === "regular"}
            onClick={() => changeSearchMode("regular")}
          >
            Regular Search
          </button>

          {!usePreview && (
            <button
              type="button"
              style={searchModeStyle("semantic")}
              disabled={semanticLoading}
              aria-pressed={searchMode === "semantic"}
              onClick={() => changeSearchMode("semantic")}
            >
              Semantic Search
            </button>
          )}
        </div>

        {/* Search description */}
        <p
          className="discover-subtitle"
          style={{
            textAlign: "center",
            marginBottom: "15px",
          }}
        >
          {searchMode === "regular"
            ? "Search by startup name, industry, or keywords."
            : "Find startups that align with your interests and ideas."}
        </p>

        {/* Search bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();

            if (searchMode === "semantic") {
              handleSemanticSearch();
            }
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            width: "100%",
            marginBottom: "15px",
          }}
        >
          <input
            type="text"
            placeholder={
              searchMode === "regular"
                ? "Search startups..."
                : "Describe what you're looking for..."
            }
            value={search}
            disabled={semanticLoading}
            onChange={(e) => {
              setSearch(e.target.value);
              setSemanticSubmitted(false);
              setSemanticResults([]);
              setSemanticError("");
            }}
            className="startup-search"
            style={{
              flex: 1,
              minWidth: 0,
              margin: 0,
            }}
          />

          {searchMode === "semantic" && (
            <button
              type="submit"
              disabled={
                semanticLoading ||
                loading ||
                !search.trim()
              }
              style={{
                backgroundColor: "#ec4899",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "12px 22px",
                fontWeight: "600",
                cursor:
                  semanticLoading || !search.trim()
                    ? "default"
                    : "pointer",
                opacity:
                  semanticLoading || !search.trim()
                    ? 0.6
                    : 1,
              }}
            >
              {semanticLoading ? "Searching..." : "Search"}
            </button>
          )}
        </form>

        {semanticError && (
          <p role="alert">{semanticError}</p>
        )}

        {/* Filters */}
        <div className="startup-filters">
          <div>
            <label htmlFor="industry">Industry</label>

            <select
              id="industry"
              className="startup-filter"
              value={selectedIndustry}
              onChange={(e) =>
                setSelectedIndustry(e.target.value)
              }
            >
              <option value="All">All Industries</option>

              {industries.map((industry) => (
                <option key={industry} value={industry}>
                  {industry}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="location">Location</label>

            <select
              id="location"
              className="startup-filter"
              value={selectedLocation}
              onChange={(e) =>
                setSelectedLocation(e.target.value)
              }
            >
              <option value="All">All Locations</option>

              {locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="stage">Funding Stage</label>

            <select
              id="stage"
              className="startup-filter"
              value={selectedStage}
              onChange={(e) =>
                setSelectedStage(e.target.value)
              }
            >
              <option value="All">All Stages</option>

              {stages.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Startup results */}
      <div className="results-toolbar">
        <h2 className="results-title">
          {showSaved
            ? "Saved Startups"
            : searchMode === "semantic" && semanticSubmitted
            ? "Semantic Search Results"
            : "Explore Startups"}{" "}
          ({filteredStartups.length})
        </h2>

        <button
          onClick={() => setShowSaved(!showSaved)}
          className="saved-toggle"
        >
          {showSaved ? "View All Startups" : "♡ View Saved"}
        </button>
      </div>

      {!user && (
        <p className="login-message">
          <Link to="/login">Log in</Link> to save startups
          to your account.
        </p>
      )}

      {savedError && (
        <div role="alert">
          <p>{savedError}</p>
          <button onClick={retrySaved}>
            Retry saved startups
          </button>
        </div>
      )}

      {usePreview && (
        <p>
          Preview entries cannot be saved until they are
          imported into the team database.
        </p>
      )}

      {!usePreview && loading && (
        <div className="empty-results">
          Loading startups...
        </div>
      )}

      {!usePreview && error && (
        <div className="empty-results">{error}</div>
      )}

      {searchMode === "semantic" && semanticLoading && (
        <div className="empty-results">
          Finding startups related to your search...
        </div>
      )}

      {(usePreview || (!loading && !error)) &&
        !semanticLoading &&
        !(searchMode === "semantic" && semanticError) && (
          <>
            <div className="startup-grid">
              {filteredStartups.map((startup) =>
                renderStartupCard(startup, usePreview)
              )}
            </div>

            {filteredStartups.length === 0 && (
              <div className="empty-results">
                {startups.length === 0
                  ? "No startups are available yet."
                  : "No startups match your search or filters."}
              </div>
            )}
          </>
        )}

      <p className="discover-footer">
        Made with ♡ | Startup Discovery
      </p>
    </main>
  );
}
