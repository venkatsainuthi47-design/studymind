import { useState, useEffect, useRef } from "react";
import { explainConcept } from "../api/groq";
import { getWeakTopics } from "../api/hindsight";
import useStudyStore from "../store/useStudyStore";
import ReactMarkdown from "react-markdown";

export default function Tutor() {
  const { user } = useStudyStore();
  const [messages, setMessages]       = useState([
    { role: "ai", text: "Hi! I'm your AI tutor 👋\n\nAsk me anything or attach a file and I'll answer questions about it.\n\n**Try asking:**\n- *Explain Newton's laws step by step*\n- *What is photosynthesis?*\n- *Summarize the attached file*" }
  ]);
  const [input, setInput]             = useState("");
  const [streaming, setStreaming]     = useState(false);
  const [weakTopics, setWeakTopics]   = useState([]);
  const [attachment, setAttachment]   = useState(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const bottomRef                     = useRef(null);
  const fileInputRef                  = useRef(null);

  useEffect(() => {
    async function loadWeak() {
      const weak = await getWeakTopics(user?.id || "demo");
      setWeakTopics(weak);
    }
    loadWeak();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleFileAttach(e) {
    const file = e.target.files[0];
    if (!file) return;
    setLoadingFile(true);
    try {
      let content = "";
      if (file.type === "text/plain") {
        content = await new Promise((res) => {
          const reader = new FileReader();
          reader.onload = (e) => res(e.target.result);
          reader.readAsText(file);
        });
      } else if (file.type === "application/pdf") {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
        await new Promise((res) => setTimeout(res, 500));
        const buffer = await file.arrayBuffer();
        const pdf    = await pdfjsLib.getDocument({ data: buffer }).promise;
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const text = await page.getTextContent();
          content += text.items.map((s) => s.str).join(" ") + "\n";
        }
      }
      if (!content || content.trim().length < 5) {
        throw new Error("Could not extract text. Make sure it's a text-based PDF, not a scanned image.");
      }
      setAttachment({ name: file.name, content: content.slice(0, 6000) });
      setMessages((m) => [...m, {
        role: "ai",
        text: `📎 I've read **${file.name}**.\n\nAsk me anything about it — I can:\n- Summarize the content\n- Explain specific concepts\n- Quiz you on the material\n- Break down difficult sections`,
      }]);
    } catch (err) {
      setMessages((m) => [...m, {
        role: "ai",
        text: `⚠️ Could not read that file: ${err.message}`,
      }]);
    }
    setLoadingFile(false);
    e.target.value = "";
  }

  function removeAttachment() {
    setAttachment(null);
    setMessages((m) => [...m, { role: "ai", text: "File removed. Ask me anything!" }]);
  }

  async function sendMessage() {
    if (!input.trim() || streaming) return;
    const userText = input.trim();
    setInput("");
    setMessages((m) => [...m, { role: "user", text: userText }]);
    setMessages((m) => [...m, { role: "ai", text: "" }]);
    setStreaming(true);

    const history = messages.slice(-6).map((m) => ({
      role: m.role === "ai" ? "assistant" : "user",
      content: m.text,
    }));

    const fullQuestion = attachment
      ? `Based on this document titled "${attachment.name}":\n\n${attachment.content}\n\nQuestion: ${userText}`
      : userText;

    try {
      await explainConcept(fullQuestion, history, weakTopics, (chunk) => {
        setMessages((m) => {
          const updated = [...m];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            text: updated[updated.length - 1].text + chunk,
          };
          return updated;
        });
      });
    } catch (err) {
      setMessages((m) => {
        const updated = [...m];
        updated[updated.length - 1].text = "Sorry, something went wrong. Please try again.";
        return updated;
      });
    }
    setStreaming(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  const suggestions = [
    "Explain photosynthesis step by step",
    "What is Newton's second law?",
    "Summarize the French Revolution",
    "How does DNA replication work?",
  ];

  const markdownComponents = {
    p: ({ children }) => (
      <p style={{ margin: "0 0 12px 0", lineHeight: 1.8, color: "#ddd" }}>{children}</p>
    ),
    strong: ({ children }) => (
      <strong style={{ fontWeight: 600, color: "#F97316" }}>{children}</strong>
    ),
    em: ({ children }) => (
      <em style={{ color: "#aaa", fontStyle: "italic" }}>{children}</em>
    ),
    ul: ({ children }) => (
      <ul style={{ paddingLeft: 20, margin: "6px 0 14px", display: "flex", flexDirection: "column", gap: 6 }}>{children}</ul>
    ),
    ol: ({ children }) => (
      <ol style={{ paddingLeft: 20, margin: "6px 0 14px", display: "flex", flexDirection: "column", gap: 6 }}>{children}</ol>
    ),
    li: ({ children }) => (
      <li style={{ lineHeight: 1.7, color: "#ccc", paddingLeft: 4 }}>{children}</li>
    ),
    h1: ({ children }) => (
      <h1 style={{
        fontSize: 18, fontWeight: 700, color: "#ececec",
        margin: "20px 0 10px", paddingBottom: 8,
        borderBottom: "0.5px solid #3f3f3f",
      }}>{children}</h1>
    ),
    h2: ({ children }) => (
      <h2 style={{
        fontSize: 16, fontWeight: 600, color: "#ececec",
        margin: "18px 0 8px",
      }}>{children}</h2>
    ),
    h3: ({ children }) => (
      <h3 style={{
        fontSize: 14, fontWeight: 600, color: "#F97316",
        margin: "14px 0 6px",
      }}>{children}</h3>
    ),
    code: ({ inline, children }) => inline ? (
      <code style={{
        background: "#1a1a1a", color: "#F97316",
        padding: "2px 7px", borderRadius: 4,
        fontSize: 13, fontFamily: "monospace",
        border: "0.5px solid #3f3f3f",
      }}>{children}</code>
    ) : (
      <code style={{
        display: "block", background: "#1a1a1a", color: "#ececec",
        padding: "14px 16px", borderRadius: 8, fontSize: 13,
        fontFamily: "monospace", overflowX: "auto",
      }}>{children}</code>
    ),
    pre: ({ children }) => (
      <pre style={{
        background: "#1a1a1a", padding: "14px 16px",
        borderRadius: 10, overflowX: "auto",
        margin: "12px 0", border: "0.5px solid #3f3f3f",
        lineHeight: 1.6,
      }}>{children}</pre>
    ),
    blockquote: ({ children }) => (
      <blockquote style={{
        borderLeft: "3px solid #F97316",
        margin: "14px 0",
        padding: "10px 16px",
        background: "#1c1400",
        borderRadius: "0 8px 8px 0",
        color: "#ccc",
        fontStyle: "normal",
      }}>{children}</blockquote>
    ),
    hr: () => (
      <hr style={{ border: "none", borderTop: "0.5px solid #3f3f3f", margin: "16px 0" }} />
    ),
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", display: "flex", flexDirection: "column", height: "calc(100vh - 80px)" }}>

      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4, color: "#ececec" }}>Ask AI</h1>
        <p style={{ fontSize: 14, color: "#666" }}>
          Ask me anything or attach a file to get answers about your material.
        </p>
        {weakTopics.length > 0 && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
            <span style={{ fontSize: 12, color: "#666" }}>Focusing on:</span>
            {weakTopics.map((t) => (
              <span key={t} style={{
                fontSize: 11, padding: "2px 8px", borderRadius: 20,
                background: "#2d0a0a", color: "#ef4444",
                border: "0.5px solid #7f1d1d",
              }}>{t}</span>
            ))}
          </div>
        )}
      </div>

      {/* Messages */}
      <div style={{
        flex: 1, overflowY: "auto", display: "flex",
        flexDirection: "column", gap: 16, paddingBottom: 16,
      }}>

        {/* Suggestion chips */}
        {messages.length === 1 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => setInput(s)}
                style={{
                  padding: "8px 14px", borderRadius: 20,
                  border: "0.5px solid #3f3f3f", background: "#2f2f2f",
                  fontSize: 13, color: "#F97316", cursor: "pointer",
                  transition: "all 0.15s",
                }}
                onMouseOver={(e) => e.currentTarget.style.background = "#3f3f3f"}
                onMouseOut={(e)  => e.currentTarget.style.background = "#2f2f2f"}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} style={{
            display: "flex",
            justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
            alignItems: "flex-start",
          }}>
            {msg.role === "ai" && (
              <div style={{
                width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                background: "#F97316", display: "flex",
                alignItems: "center", justifyContent: "center",
                color: "white", fontSize: 12, fontWeight: 600,
                marginRight: 10, marginTop: 2,
              }}>S</div>
            )}
            <div style={{
              maxWidth: msg.role === "user" ? "70%" : "88%",
              padding: "16px 20px",
              borderRadius: msg.role === "user" ? "18px 18px 4px 18px" : "4px 18px 18px 18px",
              background: msg.role === "user" ? "#F97316" : "#2a2a2a",
              border: msg.role === "user" ? "none" : "0.5px solid #3f3f3f",
              color: msg.role === "user" ? "white" : "#ececec",
              fontSize: 14, lineHeight: 1.7,
            }}>
              {msg.role === "user" ? (
                <p style={{ margin: 0, lineHeight: 1.6 }}>{msg.text}</p>
              ) : (
                <ReactMarkdown components={markdownComponents}>
                  {msg.text}
                </ReactMarkdown>
              )}
              {streaming && i === messages.length - 1 && msg.role === "ai" && (
                <span style={{
                  display: "inline-block", width: 8, height: 14,
                  background: "#F97316", marginLeft: 2, borderRadius: 2,
                  animation: "blink 1s infinite",
                }} />
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Attachment preview */}
      {attachment && (
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "8px 14px", marginBottom: 8,
          background: "#1c1400", border: "0.5px solid #7c4a00",
          borderRadius: 10, fontSize: 13,
        }}>
          <span style={{ fontSize: 16 }}>📎</span>
          <span style={{ color: "#F97316", flex: 1 }}>{attachment.name}</span>
          <button
            onClick={removeAttachment}
            style={{
              background: "transparent", border: "none",
              color: "#666", cursor: "pointer", fontSize: 18,
              padding: "0 4px", lineHeight: 1,
            }}
          >×</button>
        </div>
      )}

      {/* Input bar */}
      <div style={{
        display: "flex", gap: 8, alignItems: "flex-end",
        background: "#2f2f2f", border: "0.5px solid #3f3f3f",
        borderRadius: 16, padding: "10px 14px",
      }}>
        {/* Attach button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={loadingFile}
          title="Attach PDF or TXT file"
          style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: attachment ? "#1c1400" : "#3f3f3f",
            border: attachment ? "0.5px solid #7c4a00" : "none",
            cursor: "pointer", display: "flex",
            alignItems: "center", justifyContent: "center",
            transition: "all 0.2s",
          }}
        >
          {loadingFile ? (
            <span style={{ fontSize: 14 }}>⏳</span>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 1v10M4 5l4-4 4 4M2 13h12"
                stroke={attachment ? "#F97316" : "#888"}
                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt"
          onChange={handleFileAttach}
          style={{ display: "none" }}
        />

        {/* Text input */}
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={attachment ? `Ask about ${attachment.name}...` : "Ask anything... (Enter to send, Shift+Enter for new line)"}
          disabled={streaming}
          rows={1}
          style={{
            flex: 1, border: "none", outline: "none", resize: "none",
            fontSize: 14, lineHeight: 1.6, fontFamily: "inherit",
            background: "transparent", color: "#ececec",
            maxHeight: 120, overflowY: "auto",
          }}
        />

        {/* Send button */}
        <button
          onClick={sendMessage}
          disabled={streaming || !input.trim()}
          style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: input.trim() && !streaming ? "#F97316" : "#3f3f3f",
            border: "none",
            cursor: input.trim() && !streaming ? "pointer" : "default",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background 0.2s",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M2 8L14 8M14 8L9 3M14 8L9 13"
              stroke={input.trim() && !streaming ? "white" : "#666"}
              strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>

      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #3f3f3f; border-radius: 2px; }
      `}</style>
    </div>
  );
}