import { useState, useEffect } from "react";
import { generateStudyPlan } from "../api/groq";
import { getWeakTopics } from "../api/hindsight";
import { getMaterials, supabase } from "../api/supabase";
import useStudyStore from "../store/useStudyStore";

export default function Planner() {
  const { user } = useStudyStore();
  const [examDate, setExamDate]   = useState("");
  const [hours, setHours]         = useState(2);
  const [plan, setPlan]           = useState(null);
  const [loading, setLoading]     = useState(false);
  const [completedSessions, setCompletedSessions] = useState({});

  useEffect(() => { loadSavedPlan(); }, []);

  async function loadSavedPlan() {
    const { data } = await supabase
      .from("study_plans")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1);
    if (data && data.length > 0) setPlan(data[0].plan);
  }

  async function handleGenerate() {
    if (!examDate) return;
    setLoading(true);
    try {
      const weak   = await getWeakTopics(user.id);
      const mats   = await getMaterials(user.id);
      const topics = mats?.map((m) => m.title) || ["General study"];
      const generated = await generateStudyPlan(topics, examDate, hours, weak);
      setPlan(generated);
      await supabase.from("study_plans").insert({
        user_id: user.id,
        exam_date: examDate,
        plan: generated,
      });
    } catch (err) {
      alert("Failed to generate plan: " + err.message);
    }
    setLoading(false);
  }

  function toggleSession(dayIdx, sessionIdx) {
    const key = `${dayIdx}-${sessionIdx}`;
    setCompletedSessions((s) => ({ ...s, [key]: !s[key] }));
  }

  const typeColors = {
    quiz:      { bg: "#1c1400", color: "#F97316", border: "0.5px solid #7c4a00" },
    flashcard: { bg: "#052e16", color: "#22c55e", border: "0.5px solid #166534" },
    review:    { bg: "#1e1b4b", color: "#818cf8", border: "0.5px solid #3730a3" },
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4, color: "#ececec" }}>Study Planner</h1>
        <p style={{ fontSize: 14, color: "#666" }}>
          Set your exam date and get a personalized day-by-day study plan.
        </p>
      </div>

      {/* Generator card */}
      <div style={card}>
        <p style={cardTitle}>Generate a new plan</p>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 12, color: "#666" }}>Exam date</label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              style={{
                padding: "10px 14px", borderRadius: 8,
                border: "0.5px solid #3f3f3f",
                background: "#2a2a2a", color: "#ececec",
                fontSize: 14, outline: "none", fontFamily: "inherit",
              }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ fontSize: 12, color: "#666" }}>
              Hours per day: <strong style={{ color: "#ececec" }}>{hours}h</strong>
            </label>
            <input
              type="range" min={1} max={8} value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              style={{ width: 160, marginTop: 6 }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button
              onClick={handleGenerate}
              disabled={loading || !examDate}
              style={{
                padding: "10px 24px", borderRadius: 8,
                background: examDate ? "#F97316" : "#2a2a2a",
                color: examDate ? "white" : "#555",
                border: "none", fontSize: 14, fontWeight: 500,
                cursor: examDate ? "pointer" : "not-allowed",
                transition: "all 0.2s",
              }}
            >
              {loading ? "Generating..." : "Generate plan ✨"}
            </button>
          </div>
        </div>

        {/* Legend */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {Object.entries(typeColors).map(([type, { bg, color, border }]) => (
            <div key={type} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 10, height: 10, borderRadius: 2, background: bg, border }} />
              <span style={{ fontSize: 12, color: "#666", textTransform: "capitalize" }}>{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div style={{
          ...card, marginTop: 16, textAlign: "center",
          padding: "40px 20px", color: "#666", fontSize: 14,
        }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🤖</div>
          Building your personalized plan based on your weak topics...
        </div>
      )}

      {/* Plan */}
      {plan && !loading && (
        <div style={{ marginTop: 20 }}>
          <p style={{ fontSize: 13, fontWeight: 500, color: "#888", marginBottom: 12 }}>
            Your study plan — {plan.length} days
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {plan.map((day, dayIdx) => {
              const totalMins      = day.sessions.reduce((a, s) => a + s.duration, 0);
              const completedCount = day.sessions.filter((_, si) => completedSessions[`${dayIdx}-${si}`]).length;

              return (
                <div key={dayIdx} style={card}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div>
                      <span style={{ fontSize: 14, fontWeight: 500, color: "#ececec" }}>{day.day}</span>
                      <span style={{ fontSize: 12, color: "#555", marginLeft: 8 }}>{day.date}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 12, color: "#666" }}>{totalMins} min</span>
                      {completedCount > 0 && (
                        <span style={{
                          fontSize: 11, padding: "2px 8px", borderRadius: 20,
                          background: "#052e16", color: "#22c55e",
                          border: "0.5px solid #166534",
                        }}>
                          {completedCount}/{day.sessions.length} done
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {day.sessions.map((session, sessionIdx) => {
                      const key       = `${dayIdx}-${sessionIdx}`;
                      const done      = completedSessions[key];
                      const typeStyle = typeColors[session.type] || typeColors.review;

                      return (
                        <div
                          key={sessionIdx}
                          onClick={() => toggleSession(dayIdx, sessionIdx)}
                          style={{
                            display: "flex", alignItems: "center", gap: 10,
                            padding: "10px 12px", borderRadius: 8,
                            background: done ? "#1a1a1a" : "#2a2a2a",
                            border: "0.5px solid #3f3f3f",
                            cursor: "pointer", transition: "all 0.15s",
                            opacity: done ? 0.5 : 1,
                          }}
                        >
                          <div style={{
                            width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
                            border: done ? "none" : "1.5px solid #3f3f3f",
                            background: done ? "#F97316" : "transparent",
                            display: "flex", alignItems: "center", justifyContent: "center",
                          }}>
                            {done && (
                              <svg width="10" height="10" viewBox="0 0 10 10">
                                <polyline points="1.5 5 4 7.5 8.5 2.5" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            )}
                          </div>

                          <span style={{
                            flex: 1, fontSize: 13,
                            color: done ? "#555" : "#ccc",
                            textDecoration: done ? "line-through" : "none",
                          }}>
                            {session.topic}
                          </span>

                          <span style={{
                            fontSize: 11, padding: "2px 8px", borderRadius: 20,
                            background: typeStyle.bg, color: typeStyle.color,
                            border: typeStyle.border, textTransform: "capitalize",
                          }}>
                            {session.type}
                          </span>

                          <span style={{ fontSize: 12, color: "#555", minWidth: 40, textAlign: "right" }}>
                            {session.duration}m
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!plan && !loading && (
        <div style={{
          ...card, marginTop: 16, textAlign: "center",
          padding: "48px 20px", color: "#555",
        }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📅</div>
          <p style={{ fontSize: 14 }}>Set your exam date and generate a plan to get started.</p>
        </div>
      )}
    </div>
  );
}

const card      = { background: "#2f2f2f", border: "0.5px solid #3f3f3f", borderRadius: 12, padding: "20px" };
const cardTitle = { fontSize: 13, fontWeight: 500, color: "#ececec", marginBottom: 16 };