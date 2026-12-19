import { useState } from "react";

export default function FlashCard({ card, onRate }) {
  const [flipped, setFlipped] = useState(false);

  function handleRate(rating) {
    setFlipped(false);
    setTimeout(() => onRate(rating), 200);
  }

  return (
    <div style={{ perspective: 1000 }}>
      <div
        onClick={() => !flipped && setFlipped(true)}
        style={{
          minHeight: 240, borderRadius: 16,
          background: flipped ? "#F97316" : "#2f2f2f",
          border: flipped ? "none" : "0.5px solid #3f3f3f",
          padding: "40px 32px",
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          cursor: flipped ? "default" : "pointer",
          transition: "background 0.3s ease",
          textAlign: "center",
        }}
      >
        {!flipped ? (
          <>
            <div style={{ fontSize: 11, color: "#555", marginBottom: 16, letterSpacing: 1, textTransform: "uppercase" }}>
              Question
            </div>
            <p style={{ fontSize: 18, fontWeight: 500, color: "#ececec", lineHeight: 1.6 }}>
              {card.front}
            </p>
            <div style={{ marginTop: 24, fontSize: 12, color: "#555" }}>
              Click to reveal answer
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", marginBottom: 16, letterSpacing: 1, textTransform: "uppercase" }}>
              Answer
            </div>
            <p style={{ fontSize: 18, fontWeight: 500, color: "white", lineHeight: 1.6 }}>
              {card.back}
            </p>
            <div style={{ display: "flex", gap: 10, marginTop: 32 }}>
              {[
                { label: "Hard", rating: 1, bg: "#2d0a0a", color: "#ef4444", border: "0.5px solid #7f1d1d" },
                { label: "OK",   rating: 2, bg: "#1c1400", color: "#F97316", border: "0.5px solid #7c4a00" },
                { label: "Easy", rating: 3, bg: "#052e16", color: "#22c55e", border: "0.5px solid #166534" },
              ].map(({ label, rating, bg, color, border }) => (
                <button
                  key={label}
                  onClick={(e) => { e.stopPropagation(); handleRate(rating); }}
                  style={{
                    padding: "10px 20px", borderRadius: 8,
                    border, background: bg,
                    color, fontSize: 13, fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}