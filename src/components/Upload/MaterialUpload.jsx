import { useState } from "react";
import { supabase } from "../../api/supabase";
import { generateFlashcards, generateQuiz } from "../../api/groq";
import { saveFlashcards, saveQuizQuestions } from "../../api/supabase";
import useStudyStore from "../../store/useStudyStore";

export default function MaterialUpload({ onUploadComplete }) {
  const { user } = useStudyStore();
  const [loading, setLoading]   = useState(false);
  const [status, setStatus]     = useState("");
  const [error, setError]       = useState("");
  const [dragging, setDragging] = useState(false);

  async function extractText(file) {
    if (file.type === "text/plain") {
      return new Promise((res) => {
        const reader = new FileReader();
        reader.onload = (e) => res(e.target.result);
        reader.readAsText(file);
      });
    }
    const pdfjsLib = await import("pdfjs-dist");
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
    const buffer = await file.arrayBuffer();
    const pdf    = await pdfjsLib.getDocument({ data: buffer }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page    = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((s) => s.str).join(" ") + "\n";
    }
    return text;
  }

  async function processFile(file) {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      setStatus("Reading file...");
      const text = await extractText(file);
      if (!text || text.trim().length < 50) {
        throw new Error("Could not extract enough text. Try a text-based PDF.");
      }
      setStatus("Saving material...");
      const { data: material, error: dbErr } = await supabase
        .from("materials")
        .insert({ user_id: user.id, title: file.name, content: text.slice(0, 20000) })
        .select()
        .single();
      if (dbErr) throw dbErr;

      setStatus("Generating flashcards with AI...");
      const cards = await generateFlashcards(text.slice(0, 4000), 10);
      await saveFlashcards(user.id, material.id, cards);

      setStatus("Generating quiz questions with AI...");
      const questions = await generateQuiz(text.slice(0, 4000), file.name);
      await saveQuizQuestions(user.id, material.id, questions, file.name);

      setStatus("Done!");
      if (onUploadComplete) onUploadComplete(material);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setStatus("");
    }
    setLoading(false);
  }

  function handleFileInput(e) { processFile(e.target.files[0]); }
  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    processFile(e.dataTransfer.files[0]);
  }

  return (
    <div>
      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        style={{
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          gap: 10, padding: "40px 20px",
          border: `2px dashed ${dragging ? "#534AB7" : "#ddd"}`,
          borderRadius: 12, cursor: loading ? "not-allowed" : "pointer",
          background: dragging ? "#EEEDFE" : "#fafafa",
          transition: "all 0.2s",
        }}
      >
        <div style={{ fontSize: 32 }}>📄</div>
        <div style={{ fontSize: 14, fontWeight: 500, color: "#333" }}>
          {loading ? status : "Drop your PDF or TXT file here"}
        </div>
        <div style={{ fontSize: 12, color: "#aaa" }}>
          {loading ? "This takes about 20 seconds..." : "or click to browse"}
        </div>
        <input
          type="file"
          accept=".pdf,.txt"
          onChange={handleFileInput}
          disabled={loading}
          style={{ display: "none" }}
        />
      </label>

      {loading && (
        <div style={{ marginTop: 12, padding: "10px 16px", background: "#EEEDFE", borderRadius: 8, fontSize: 13, color: "#534AB7" }}>
          ⏳ {status}
        </div>
      )}
      {error && (
        <div style={{ marginTop: 12, padding: "10px 16px", background: "#FEE2E2", borderRadius: 8, fontSize: 13, color: "#dc2626" }}>
          ⚠️ {error}
        </div>
      )}
      {status === "Done!" && !loading && (
        <div style={{ marginTop: 12, padding: "10px 16px", background: "#DCFCE7", borderRadius: 8, fontSize: 13, color: "#16a34a" }}>
          ✅ Material uploaded! Flashcards and quiz questions are ready.
        </div>
      )}
    </div>
  );
}