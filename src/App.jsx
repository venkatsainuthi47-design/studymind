import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, NavLink } from "react-router-dom";
import { supabase } from "./api/supabase";
import useStudyStore from "./store/useStudyStore";
import Dashboard from "./pages/Dashboard";
import Quiz from "./pages/Quiz";
import Flashcards from "./pages/Flashcards";
import Tutor from "./pages/Tutor";
import Planner from "./pages/Planner";

export default function App() {
  const { user, setUser } = useStudyStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", color:"#888", background:"#212121" }}>
      Loading...
    </div>
  );
  if (!user) return <LoginPage />;

  return (
    <BrowserRouter>
      <div style={{ display:"flex", minHeight:"100vh" }}>
        <Sidebar user={user} />
        <main style={{ flex:1, padding:"32px", overflowY:"auto", background:"#212121" }}>
          <Routes>
            <Route path="/"           element={<Dashboard />} />
            <Route path="/quiz"       element={<Quiz />} />
            <Route path="/flashcards" element={<Flashcards />} />
            <Route path="/tutor"      element={<Tutor />} />
            <Route path="/planner"    element={<Planner />} />
            <Route path="*"           element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

function Sidebar({ user }) {
  async function handleLogout() {
    await supabase.auth.signOut();
  }

  const links = [
    { to: "/",           label: "Dashboard" },
    { to: "/tutor",      label: "Ask AI" },
    { to: "/quiz",       label: "Quiz" },
    { to: "/flashcards", label: "Flashcards" },
    { to: "/planner",    label: "Planner" },
  ];

  return (
    <aside style={{
      width: 220,
      background: "#171717",
      borderRight: "0.5px solid #2f2f2f",
      display: "flex",
      flexDirection: "column",
      padding: "24px 16px",
      gap: 4,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 32 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: "#F97316", display: "flex",
          alignItems: "center", justifyContent: "center",
          color: "white", fontWeight: 600, fontSize: 16,
        }}>S</div>
        <span style={{ fontWeight: 600, fontSize: 16, color: "#ececec" }}>StudyMind</span>
      </div>

      {links.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          style={({ isActive }) => ({
            padding: "10px 14px",
            borderRadius: 8,
            fontSize: 14,
            fontWeight: isActive ? 500 : 400,
            color: isActive ? "#ececec" : "#8e8e8e",
            background: isActive ? "#2f2f2f" : "transparent",
            transition: "all 0.15s",
          })}
        >
          {label}
        </NavLink>
      ))}

      <div style={{ marginTop: "auto", borderTop: "0.5px solid #2f2f2f", paddingTop: 16 }}>
        <div style={{ fontSize: 12, color: "#666", marginBottom: 8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {user.email}
        </div>
        <button
          onClick={handleLogout}
          style={{
            width: "100%", padding: "8px 14px",
            borderRadius: 8, border: "0.5px solid #3f3f3f",
            background: "transparent", fontSize: 13, color: "#8e8e8e",
          }}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}

function LoginPage() {
  const [mode, setMode]         = useState("login");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent]         = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [success, setSuccess]   = useState("");

  async function handleSignUp(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setError(error.message);
    else setSuccess("Account created! Check your email to confirm, then log in.");
    setLoading(false);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setLoading(false);
  }

  async function handleMagicLink(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    await supabase.auth.signInWithOtp({ email });
    setSent(true);
    setLoading(false);
  }

  function switchMode(newMode) {
    setMode(newMode);
    setError("");
    setSuccess("");
    setSent(false);
    setEmail("");
    setPassword("");
  }

  return (
    <div style={{
      minHeight: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center",
      background: "#212121",
    }}>
      <div style={{
        background: "#2f2f2f", borderRadius: 16,
        border: "0.5px solid #3f3f3f",
        padding: "40px 40px", width: 400,
        textAlign: "center",
      }}>

        {/* Logo */}
        <div style={{
          width: 48, height: 48, borderRadius: 12,
          background: "#F97316", display: "flex",
          alignItems: "center", justifyContent: "center",
          color: "white", fontWeight: 700, fontSize: 22,
          margin: "0 auto 12px",
        }}>S</div>

        <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4, color: "#ececec" }}>
          StudyMind
        </h1>
        <p style={{ fontSize: 14, color: "#666", marginBottom: 24 }}>
          Your AI-powered study companion
        </p>

        {/* Tab switcher */}
        <div style={{
          display: "flex", background: "#1a1a1a",
          borderRadius: 10, padding: 4,
          marginBottom: 24, gap: 4,
        }}>
          {[
            { key: "login",  label: "Log in"      },
            { key: "signup", label: "Sign up"      },
            { key: "magic",  label: "Magic link"   },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => switchMode(key)}
              style={{
                flex: 1, padding: "8px 0",
                borderRadius: 8, border: "none",
                background: mode === key ? "#F97316" : "transparent",
                color: mode === key ? "white" : "#666",
                fontSize: 13, fontWeight: mode === key ? 500 : 400,
                cursor: "pointer", transition: "all 0.2s",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Error message */}
        {error && (
          <div style={{
            background: "#2d0a0a", border: "0.5px solid #7f1d1d",
            borderRadius: 8, padding: "10px 14px",
            fontSize: 13, color: "#ef4444",
            marginBottom: 16, textAlign: "left",
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Success message */}
        {success && (
          <div style={{
            background: "#052e16", border: "0.5px solid #166534",
            borderRadius: 8, padding: "10px 14px",
            fontSize: 13, color: "#22c55e",
            marginBottom: 16, textAlign: "left",
          }}>
            ✅ {success}
          </div>
        )}

        {/* ── Login form ── */}
        {mode === "login" && (
          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={inputStyle}
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={inputStyle}
            />
            <button type="submit" disabled={loading} style={btnStyle}>
              {loading ? "Logging in..." : "Log in"}
            </button>
            <p style={{ fontSize: 12, color: "#555", marginTop: 4 }}>
              No account?{" "}
              <span
                onClick={() => switchMode("signup")}
                style={{ color: "#F97316", cursor: "pointer" }}
              >
                Sign up free
              </span>
            </p>
          </form>
        )}

        {/* ── Sign up form ── */}
        {mode === "signup" && (
          <form onSubmit={handleSignUp} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={inputStyle}
            />
            <input
              type="password"
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              style={inputStyle}
            />
            <button type="submit" disabled={loading} style={btnStyle}>
              {loading ? "Creating account..." : "Create account"}
            </button>
            <p style={{ fontSize: 12, color: "#555", marginTop: 4 }}>
              Already have an account?{" "}
              <span
                onClick={() => switchMode("login")}
                style={{ color: "#F97316", cursor: "pointer" }}
              >
                Log in
              </span>
            </p>
          </form>
        )}

        {/* ── Magic link form ── */}
        {mode === "magic" && (
          sent ? (
            <div style={{
              background: "#1c1400", border: "0.5px solid #7c4a00",
              borderRadius: 10, padding: 20,
              fontSize: 14, color: "#F97316",
            }}>
              📧 Check your email for a magic link to sign in!
            </div>
          ) : (
            <form onSubmit={handleMagicLink} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={inputStyle}
              />
              <button type="submit" disabled={loading} style={btnStyle}>
                {loading ? "Sending..." : "Send magic link"}
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
}

const inputStyle = {
  padding: "12px 16px", borderRadius: 10,
  border: "0.5px solid #3f3f3f",
  background: "#1a1a1a", color: "#ececec",
  fontSize: 14, outline: "none", width: "100%",
  fontFamily: "inherit",
};

const btnStyle = {
  padding: "12px 16px", borderRadius: 10,
  background: "#F97316", color: "white",
  border: "none", fontSize: 14, fontWeight: 500,
  cursor: "pointer", width: "100%",
  fontFamily: "inherit",
};