import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// Save generated flashcards
export async function saveFlashcards(userId, materialId, cards) {
  const rows = cards.map((c) => ({
    user_id: userId,
    material_id: materialId,
    front: c.front,
    back: c.back,
  }));
  return supabase.from("flashcards").insert(rows);
}

// Save generated quiz questions
export async function saveQuizQuestions(userId, materialId, questions, topic) {
  const rows = questions.map((q) => ({
    user_id: userId,
    material_id: materialId,
    topic,
    question: q.question,
    options: q.options,
    correct_answer: q.answer,
    explanation: q.explanation,
  }));
  return supabase.from("quiz_questions").insert(rows);
}

// Get flashcards due for review today
export async function getDueFlashcards(userId) {
  const { data } = await supabase
    .from("flashcards")
    .select("*")
    .eq("user_id", userId)
    .eq("mastered", false)
    .lte("next_review", new Date().toISOString());
  return data;
}

// Update flashcard after review
export async function updateFlashcard(id, mastered, intervalDays) {
  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + intervalDays);
  return supabase
    .from("flashcards")
    .update({ mastered, interval_days: intervalDays, next_review: nextReview })
    .eq("id", id);
}

// Get all materials for a user
export async function getMaterials(userId) {
  const { data } = await supabase
    .from("materials")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return data;
}

// Get quiz questions for a material
export async function getQuizQuestions(userId, materialId) {
  const { data } = await supabase
    .from("quiz_questions")
    .select("*")
    .eq("user_id", userId)
    .eq("material_id", materialId);
  return data;
}