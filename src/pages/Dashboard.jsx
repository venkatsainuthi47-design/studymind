import { useEffect, useState } from "react";
import { getTopicPerformance, getLearningSpeed, getStreak, getWeakTopics } from "../api/hindsight";
import { generateInsight } from "../api/groq";
import { getMaterials } from "../api/supabase";
import useStudyStore from "../store/useStudyStore";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from "recharts";

export default function Dashboard() {
  const { user, setTopicPerformance, setLearningSpeed, setStreak, setWeakTopics } = useStudyStore();
  const [topics, setTopics]       = useState([]);
  const [speed, setSpeed]         = useState([]);
  const [streak, setStreakLocal]  = useState({ current_streak: 0, longest_streak: 0 });
  const [insight, setInsight]     = useState("");
  const [materials, setMaterials] = useState([]);
  const [loadingInsight, setLoadingInsight] = useState(true);
  const [plan, setPlan] = useState([
    { label: "Review cell membranes",      duration: "20 min", done: true  },
    { label: "Quiz: organic chemistry",    duration: "15 min", done: false },
    { label: "Flashcards: thermodynamics", duration: "10 min", done: false },
    { label: "Review genetics notes",      duration: "10 min", done: false },
  ]);

  useEffect(() => {
    async function load() {
      const userId = user?.id || "demo";
      const [t, s, st, mats] = await Promise.all([
        getTopicPerformance(userId),
        getLearningSpeed(userId),
        getStreak(userId),
        getMaterials(userId),
      ]);
      setTopics(t || []);
      setSpeed(s || []);
      setStreakLocal(st || { current_streak: 0, longest_streak: 0 });
      setMaterials(mats || []);
      setTopicPerformance(t || []);
      setLearningSpeed(s || []);
      setStreak(st || {});
      const weak = (t || []).filter((x) => x.accuracy < 0.7).map((x) => x.topic);
      setWeakTopics(weak);
      try {
        const ins = await generateInsight({ topics: t, streak: st, weakTopics: weak });
        setInsight(ins);
      } catch (e) {
        setInsight("Focus on your weakest topics today to maximize your exam readiness.");
      }
      setLoadingInsight(false);
    }
    load();
  }, []);

  const overallAccuracy = topics.length
    ? Math.round(topics.reduce((a, t) => a + t.accuracy, 0) / topics.length * 100)
    : 0;

  const latestSpeed = speed.length
    ? speed[speed.length - 1].questions_per_min.toFixed(1)
    : "0.0";

  function toggleTask(i) {
    setPlan((p) => p.map((t, idx) => idx === i ? { ...t, done: !t.done } : t));
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4, color: "#ececec" }}>Dashboard</h1>
        <p style={{ fontSize: 14, color: "#666" }}>
          Welcome back{user?.email ? `, ${user.email.split("@")[0]}` : ""}! Here's your study overview.
        </p>
      </div>

      {/* Metric Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 12, marginBottom: 20 }}>
        <MetricCard label="Quiz accuracy"  value={`${overallAccuracy}%`}           sub="+5% this week"  subColor="#22c55e" />
        <MetricCard label="Learning speed" value={`${latestSpeed} q/min`}          sub="+0.6 this week" subColor="#22c55e" />
        <MetricCard label="Study streak"   value={`${streak.current_streak} days`} sub="Keep it up!"    subColor="#F97316" />
        <MetricCard label="Materials"      value={materials.length}                sub="uploaded"       subColor="#666"    />
      </div>

      {/* Charts Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>

        {/* Speed Chart */}
        <div style={card}>
          <p style={cardTitle}>Learning speed over time</p>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={speed} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2f2f2f" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#555" }} />
              <YAxis tick={{ fontSize: 11, fill: "#555" }} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: "0.5px solid #3f3f3f", background: "#2f2f2f", color: "#ececec" }}
              />
              <Line
                type="monotone"
                dataKey="questions_per_min"
                stroke="#F97316"
                strokeWidth={2}
                dot={{ r: 3, fill: "#F97316" }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Topic Mastery */}
        <div style={card}>
          <p style={cardTitle}>Topic mastery</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            {topics.length === 0 && (
              <p style={{ fontSize: 13, color: "#555" }}>Take a quiz to see your topic mastery.</p>
            )}
            {topics.map((t) => {
              const pct   = Math.round(t.accuracy * 100);
              const color = pct >= 75 ? "#22c55e" : pct >= 60 ? "#F97316" : "#ef4444";
              return (
                <div key={t.topic}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                    <span style={{ color: "#ccc" }}>{t.topic}</span>
                    <span style={{ fontWeight: 500, color }}>{pct}%</span>
                  </div>
                  <div style={{ height: 6, background: "#3f3f3f", borderRadius: 3 }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 3, transition: "width 0.6s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>

        {/* Today's Plan */}
        <div style={card}>
          <p style={cardTitle}>Today's plan</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
            {plan.map((task, i) => (
              <div
                key={i}
                onClick={() => toggleTask(i)}
                style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}
              >
                <div style={{
                  width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
                  border: task.done ? "none" : "1.5px solid #3f3f3f",
                  background: task.done ? "#F97316" : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  {task.done && (
                    <svg width="10" height="10" viewBox="0 0 10 10">
                      <polyline points="1.5 5 4 7.5 8.5 2.5" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <span style={{
                  flex: 1, fontSize: 13,
                  color: task.done ? "#555" : "#ccc",
                  textDecoration: task.done ? "line-through" : "none",
                }}>{task.label}</span>
                <span style={{ fontSize: 11, color: "#444" }}>{task.duration}</span>
              </div>
            ))}
          </div>
        </div>

        {/* AI Insight */}
        <div style={{ ...card, background: "#1a1200", border: "0.5px solid #3d2800" }}>
          <p style={{ ...cardTitle, color: "#F97316" }}>AI insight</p>
          {loadingInsight ? (
            <div style={{ fontSize: 13, color: "#666", marginTop: 8 }}>Generating insight...</div>
          ) : (
            <>
              <p style={{ fontSize: 13, color: "#ccc", lineHeight: 1.7, marginTop: 8 }}>{insight}</p>
              <button
                onClick={() => window.location.href = "/tutor"}
                style={{
                  marginTop: 14, padding: "8px 14px", borderRadius: 8,
                  border: "0.5px solid #3d2800", background: "#2a1800",
                  fontSize: 12, color: "#F97316", cursor: "pointer", fontWeight: 500,
                }}
              >
                Start a tutor session ↗
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const card = {
  background: "#2f2f2f",
  border: "0.5px solid #3f3f3f",
  borderRadius: 12,
  padding: "16px 20px",
};

const cardTitle = {
  fontSize: 13,
  fontWeight: 500,
  color: "#ececec",
  marginBottom: 4,
};

function MetricCard({ label, value, sub, subColor }) {
  return (
    <div style={card}>
      <div style={{ fontSize: 11, color: "#666", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, color: "#ececec", marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 11, color: subColor }}>{sub}</div>
    </div>
  );
}