import { useState, useEffect } from "react";
import { getDueFlashcards, updateFlashcard, getMaterials } from "../api/supabase";
import { logStudySession } from "../api/hindsight";
import FlashCard from "../components/Flashcards/FlashCard";
import MaterialUpload from "../components/Upload/MaterialUpload";
import useStudyStore from "../store/useStudyStore";

export default function Flashcards() {
  const { user } = useStudyStore();
  const [cards, setCards]         = useState([]);
  const [index, setIndex]         = useState(0);
  const [stats, setStats]         = useState({ easy: 0, ok: 0, hard: 0 });
  const [view, setView]           = useState("pick");
  const [materials, setMaterials] = useState([]);
  const [sessionStart]            = useState(Date.now());

  useEffect(() => { loadMaterials(); }, []);

  async function loadMaterials() {
    const mats = await getMaterials(user.id);
    setMaterials(mats || []);
  }

  async function startSession() {
    const due = await getDueFlashcards(user.id);
    if (!due || due.length === 0) {
      alert("No cards due for review today! Upload some material first.");
      return;
    }
    setCards(due);
    setIndex(0);
    setStats({ easy: 0, ok: 0, hard: 0 });
    setView("study");
  }

  async function handleRate(rating) {
    const card = cards[index];
    const intervals = { 1: 1, 2: 3, 3: 7 };
    const mastered  = rating === 3;
    await updateFlashcard(card.id, mastered, intervals[rating]);
    setStats((s) => ({
      easy: rating === 3 ? s.easy + 1 : s.easy,
      ok:   rating === 2 ? s.ok   + 1 : s.ok,
      hard: rating === 1 ? s.hard + 1 : s.hard,
    }));
    if (index + 1 < cards.length) {
      setIndex((i) => i + 1);
    } else {
      const minutes = Math.round((Date.now() - sessionStart) / 60000);
      await logStudySession(user.id, "flashcards", minutes, "flashcard");
      setView("done");
    }
  }

  // ── Pick view ───────────────────────────────────────────
  if (view === "pick") return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      <h1 style={h1}>Flashcards</h1>
      <p style={sub}>Spaced repetition — cards due today come back automatically.</p>
      <div style={card}>
        <p style={cardTitle}>Upload new material</p>
        <MaterialUpload onUploadComplete={() => loadMaterials()} />
      </div>
      {materials.length > 0 && (
        <div style={{ ...card, marginTop: 16 }}>
          <p style={cardTitle}>Your materials</p>
          <div style={{ fontSize: 13, color: "#666", marginBottom: 16 }}>
            {materials.length} material{materials.length !== 1 ? "s" : ""} uploaded
          </div>
          <button onClick={startSession} style={btnPrimary}>
            Start review session
          </button>
        </div>
      )}
    </div>
  );

  // ── Done view ───────────────────────────────────────────
  if (view === "done") return (
    <div style={{ maxWidth: 500, margin: "0 auto", textAlign: "center" }}>
      <h1 style={h1}>Session complete! 🎉</h1>
      <div style={{ ...card, marginTop: 24 }}>
        <p style={{ fontSize: 16, color: "#666", marginBottom: 24 }}>
          You reviewed {cards.length} cards
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: 16, marginBottom: 28 }}>
          {[
            { label: "Easy", count: stats.easy, color: "#22c55e", bg: "#052e16", border: "0.5px solid #166534" },
            { label: "OK",   count: stats.ok,   color: "#F97316", bg: "#1c1400", border: "0.5px solid #7c4a00" },
            { label: "Hard", count: stats.hard, color: "#ef4444", bg: "#2d0a0a", border: "0.5px solid #7f1d1d" },
          ].map(({ label, count, color, bg, border }) => (
            <div key={label} style={{
              background: bg, borderRadius: 10, border,
              padding: "12px 20px", textAlign: "center",
            }}>
              <div style={{ fontSize: 22, fontWeight: 700, color }}>{count}</div>
              <div style={{ fontSize: 12, color, marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button onClick={startSession}          style={btnPrimary}>Study again</button>
          <button onClick={() => setView("pick")} style={btnSecondary}>Back</button>
        </div>
      </div>
    </div>
  );

  // ── Study view ──────────────────────────────────────────
  const current = cards[index];
  return (
    <div style={{ maxWidth: 580, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#666", marginBottom: 8 }}>
        <span>Flashcards</span>
        <span>{index + 1} / {cards.length}</span>
      </div>
      <div style={{ height: 4, background: "#3f3f3f", borderRadius: 2, marginBottom: 28 }}>
        <div style={{
          width: `${((index + 1) / cards.length) * 100}%`,
          height: "100%", background: "#F97316", borderRadius: 2,
          transition: "width 0.3s ease",
        }} />
      </div>
      <FlashCard key={current.id} card={current} onRate={handleRate} />
      <p style={{ textAlign: "center", fontSize: 12, color: "#444", marginTop: 16 }}>
        Rate how well you knew it — this sets when you'll see it next
      </p>
    </div>
  );
}

const h1           = { fontSize: 24, fontWeight: 600, marginBottom: 4, color: "#ececec" };
const sub          = { fontSize: 14, color: "#666", marginBottom: 24 };
const card         = { background: "#2f2f2f", border: "0.5px solid #3f3f3f", borderRadius: 12, padding: "20px" };
const cardTitle    = { fontSize: 13, fontWeight: 500, color: "#ececec", marginBottom: 12 };
const btnPrimary   = { padding: "10px 20px", borderRadius: 8, background: "#F97316", color: "white", border: "none", fontSize: 14, cursor: "pointer", fontWeight: 500 };
const btnSecondary = { padding: "10px 20px", borderRadius: 8, background: "transparent", color: "#F97316", border: "0.5px solid #F97316", fontSize: 14, cursor: "pointer" };