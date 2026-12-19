import { useState, useEffect, useRef } from "react";
import { getMaterials, getQuizQuestions } from "../api/supabase";
import { logQuizAttempt } from "../api/hindsight";
import MaterialUpload from "../components/Upload/MaterialUpload";
import useStudyStore from "../store/useStudyStore";

export default function Quiz() {
  const { user } = useStudyStore();
  const [materials, setMaterials]   = useState([]);
  const [selected, setSelected]     = useState(null);
  const [questions, setQuestions]   = useState([]);
  const [index, setIndex]           = useState(0);
  const [answer, setAnswer]         = useState(null);
  const [score, setScore]           = useState(0);
  const [loading, setLoading]       = useState(false);
  const [view, setView]             = useState("pick");
  const startTime                   = useRef(Date.now());

  useEffect(() => { loadMaterials(); }, []);

  async function loadMaterials() {
    const mats = await getMaterials(user.id);
    setMaterials(mats || []);
  }

  async function startQuiz(material) {
    setLoading(true);
    setSelected(material);
    const qs = await getQuizQuestions(user.id, material.id);
    setQuestions(qs || []);
    setIndex(0);
    setScore(0);
    setAnswer(null);
    setView("quiz");
    startTime.current = Date.now();
    setLoading(false);
  }

  async function handleAnswer(option) {
    if (answer) return;
    setAnswer(option);
    const q         = questions[index];
    const isCorrect = option.startsWith(q.correct_answer);
    const timeTaken = Date.now() - startTime.current;
    if (isCorrect) setScore((s) => s + 1);
    await logQuizAttempt(user.id, q.topic, q.question, isCorrect, timeTaken);
    setTimeout(() => {
      if (index + 1 < questions.length) {
        setIndex((i) => i + 1);
        setAnswer(null);
        startTime.current = Date.now();
      } else {
        setView("result");
      }
    }, 1400);
  }

  // ── Pick view ───────────────────────────────────────────
  if (view === "pick") return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      <h1 style={h1}>Quiz</h1>
      <p style={sub}>Upload study material and test your knowledge.</p>

      <div style={card}>
        <p style={cardTitle}>Upload new material</p>
        <MaterialUpload onUploadComplete={() => loadMaterials()} />
      </div>

      {materials.length > 0 && (
        <div style={{ ...card, marginTop: 16 }}>
          <p style={cardTitle}>Start a quiz</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
            {materials.map((m) => (
              <button
                key={m.id}
                onClick={() => startQuiz(m)}
                disabled={loading}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "12px 16px", borderRadius: 10,
                  border: "0.5px solid #3f3f3f", background: "#2a2a2a",
                  fontSize: 14, cursor: "pointer", textAlign: "left",
                  transition: "background 0.15s",
                }}
                onMouseOver={(e) => e.currentTarget.style.background = "#3f3f3f"}
                onMouseOut={(e)  => e.currentTarget.style.background = "#2a2a2a"}
              >
                <span style={{ fontWeight: 500, color: "#ececec" }}>{m.title}</span>
                <span style={{ fontSize: 12, color: "#666" }}>
                  {new Date(m.created_at).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // ── Result view ─────────────────────────────────────────
  if (view === "result") return (
    <div style={{ maxWidth: 500, margin: "0 auto", textAlign: "center" }}>
      <h1 style={h1}>Quiz complete!</h1>
      <div style={{ ...card, marginTop: 24 }}>
        <div style={{ fontSize: 48, fontWeight: 700, color: "#F97316", marginBottom: 8 }}>
          {score}/{questions.length}
        </div>
        <div style={{ fontSize: 16, color: "#666", marginBottom: 24 }}>
          {Math.round(score / questions.length * 100)}% accuracy
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button onClick={() => startQuiz(selected)} style={btnPrimary}>Retry</button>
          <button onClick={() => setView("pick")}     style={btnSecondary}>Back</button>
        </div>
      </div>
    </div>
  );

  // ── Quiz view ───────────────────────────────────────────
  const q = questions[index];
  if (!q) return (
    <div style={{ maxWidth: 500, margin: "0 auto", textAlign: "center", ...card }}>
      <p style={{ color: "#666", fontSize: 14 }}>No questions found. Try uploading the material again.</p>
      <button onClick={() => setView("pick")} style={{ ...btnPrimary, marginTop: 16 }}>Go back</button>
    </div>
  );

  return (
    <div style={{ maxWidth: 620, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#666", marginBottom: 8 }}>
        <span>{selected?.title}</span>
        <span>{index + 1} / {questions.length}</span>
      </div>
      <div style={{ height: 4, background: "#3f3f3f", borderRadius: 2, marginBottom: 28 }}>
        <div style={{
          width: `${((index + 1) / questions.length) * 100}%`,
          height: "100%", background: "#F97316", borderRadius: 2,
          transition: "width 0.3s ease",
        }} />
      </div>

      <div style={{ ...card, marginBottom: 16 }}>
        <p style={{ fontSize: 16, fontWeight: 500, color: "#ececec", lineHeight: 1.6 }}>
          {q.question}
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {(q.options || []).map((opt) => {
          const isCorrect  = opt.startsWith(q.correct_answer);
          const isSelected = opt === answer;
          let bg     = "#2a2a2a";
          let border = "0.5px solid #3f3f3f";
          let color  = "#ccc";
          if (answer) {
            if (isCorrect)       { bg = "#052e16"; border = "0.5px solid #166534"; color = "#22c55e"; }
            else if (isSelected) { bg = "#2d0a0a"; border = "0.5px solid #7f1d1d"; color = "#ef4444"; }
          }
          return (
            <button
              key={opt}
              onClick={() => handleAnswer(opt)}
              disabled={!!answer}
              style={{
                padding: "14px 16px", borderRadius: 10,
                border, background: bg, color,
                fontSize: 14, textAlign: "left",
                cursor: answer ? "default" : "pointer",
                transition: "all 0.2s",
                fontWeight: isCorrect && answer ? 500 : 400,
              }}
              onMouseOver={(e) => { if (!answer) e.currentTarget.style.background = "#3f3f3f"; }}
              onMouseOut={(e)  => { if (!answer) e.currentTarget.style.background = "#2a2a2a"; }}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {answer && (
        <div style={{
          marginTop: 16, padding: "12px 16px",
          background: "#1a1a1a", borderRadius: 10,
          fontSize: 13, color: "#888", lineHeight: 1.6,
          border: "0.5px solid #3f3f3f",
        }}>
          💡 {q.explanation}
        </div>
      )}
    </div>
  );
}

const h1           = { fontSize: 24, fontWeight: 600, marginBottom: 4, color: "#ececec" };
const sub          = { fontSize: 14, color: "#666", marginBottom: 24 };
const card         = { background: "#2f2f2f", border: "0.5px solid #3f3f3f", borderRadius: 12, padding: "20px" };
const cardTitle    = { fontSize: 13, fontWeight: 500, color: "#ececec", marginBottom: 12 };
const btnPrimary   = { padding: "10px 20px", borderRadius: 8, background: "#F97316", color: "white", border: "none", fontSize: 14, cursor: "pointer", fontWeight: 500 };
const btnSecondary = { padding: "10px 20px", borderRadius: 8, background: "transparent", color: "#F97316", border: "0.5px solid #F97316", fontSize: 14, cursor: "pointer" };