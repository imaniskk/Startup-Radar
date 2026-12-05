import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { apiRequest } from "../lib/api";
import "./CareerChatbotPage.css";

const welcomeMessage = {
  id: "welcome",
  role: "assistant",
  content: "Hi! Tell me about a role or application, and I can offer practical tips. I can’t search for or verify current job postings, but you can share a posting for feedback.",
  citations: [],
};

export default function CareerChatbotPage() {
  const { user, session, loading: authLoading } = useAuth();
  const [messages, setMessages] = useState([welcomeMessage]);
  const [message, setMessage] = useState("");
  const [contextText, setContextText] = useState("");
  const [contextConsent, setContextConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  if (authLoading) return <main className="jobs-page"><p role="status">Loading your account…</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.user_metadata?.account_type === "founder") return <Navigate to="/jobs" replace />;

  async function submit(event) {
    event.preventDefault();
    const text = message.trim();
    const sharedContext = contextText.trim();
    if (!text || sending) return;
    if (sharedContext && !contextConsent) {
      setError("Confirm consent before sending pasted resume or application text to Google Gemini.");
      return;
    }

    setError("");
    setMessage("");
    const history = messages.filter((item) => item.id !== "welcome").slice(-8);
    setMessages((current) => [...current, {
      id: `${Date.now()}-user`,
      role: "user",
      content: text,
      citations: [],
    }]);
    setSending(true);

    try {
      const result = await apiRequest("/career-chatbot/message", {
        method: "POST",
        token: session?.access_token,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: history.map(({ role, content }) => ({ role, content })),
          context_text: sharedContext || null,
          context_consent: Boolean(sharedContext && contextConsent),
        }),
      });
      setMessages((current) => [...current, {
        id: `${Date.now()}-assistant`,
        role: "assistant",
        content: result.reply,
        citations: result.citations || [],
      }]);
      setContextText("");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setContextConsent(false);
      setSending(false);
    }
  }

  return (
    <main className="career-chat-page">
      <header className="career-chat-header">
        <h1>Career Chatbot</h1>
        <p>Get practical application tips or feedback on a job posting you share. This chatbot can’t search for current openings, and it won’t write or submit applications for you.</p>
        <p className="career-chat-privacy">
          Chat messages are sent to Google Gemini. Pasted resume or application text is optional and is sent only when you consent for that message.
        </p>
      </header>

      <section className="career-chat-panel" aria-label="Career Chatbot conversation">
        <div className="career-chat-transcript" role="log" aria-live="polite" aria-busy={sending}>
          {messages.map((item) => (
            <article className={`career-chat-message career-chat-${item.role}`} key={item.id}>
              <h2>{item.role === "assistant" ? "Career Chatbot" : "You"}</h2>
              <p>{item.content}</p>
              {item.citations?.length > 0 && (
                <ul className="career-chat-citations" aria-label="Sources">
                  {item.citations.map((citation) => (
                    <li key={citation.url}>
                      <a href={citation.url} target="_blank" rel="noopener noreferrer">
                        {citation.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
          {sending && <p className="career-chat-status" role="status">Preparing a response…</p>}
          <div ref={chatEndRef} />
        </div>

        <form className="career-chat-form" onSubmit={submit}>
          <details className="career-chat-context">
            <summary>Optionally paste resume or application text</summary>
            <label htmlFor="career-chat-context">Text to share for this message</label>
            <textarea
              id="career-chat-context"
              maxLength={10000}
              value={contextText}
              onChange={(event) => setContextText(event.target.value)}
              placeholder="Paste only the parts you want Gemini to consider."
            />
            <label className="career-chat-consent">
              <input
                type="checkbox"
                checked={contextConsent}
                onChange={(event) => setContextConsent(event.target.checked)}
              />
              I consent to send this pasted text to Google Gemini with my next message.
            </label>
            <p>This text is sent only with the next message and is not saved by Startup Radar. Remove personal details you don’t want to share.</p>
          </details>

          <label htmlFor="career-chat-message">Your message</label>
          <textarea
            id="career-chat-message"
            className="career-chat-input"
            maxLength={3000}
            required
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="For example: What should I highlight when applying for a product design role?"
          />
          {error && <p className="career-chat-error" role="alert">{error}</p>}
          <button className="account-button account-button-primary" type="submit" disabled={sending || !message.trim()}>
            {sending ? "Thinking…" : "Send"}
          </button>
        </form>
      </section>
    </main>
  );
}
