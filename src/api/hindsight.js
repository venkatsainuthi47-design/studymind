import { supabase } from "./supabase";

// Log a quiz attempt → saves to Supabase
export async function logQuizAttempt(userId, topic, question, isCorrect, timeTakenMs) {
  await supabase.from("quiz_attempts").insert({
    user_id: userId,
    topic,
    question,
    is_correct: isCorrect,
    time_taken_ms: timeTakenMs,
  });
}

// Log a study session (no-op for now, can extend later)
export async function logStudySession(userId, topic, durationMinutes, sessionType) {
  console.log("Session logged:", { userId, topic, durationMinutes, sessionType });
}

// Get topic performance from real quiz attempts
export async function getTopicPerformance(userId) {
  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("user_id", userId);

  if (error || !data || data.length === 0) {
    return [];
  }

  // Group by topic and calculate accuracy
  const topicMap = {};
  data.forEach((attempt) => {
    if (!topicMap[attempt.topic]) {
      topicMap[attempt.topic] = { correct: 0, total: 0, times: [] };
    }
    topicMap[attempt.topic].total += 1;
    if (attempt.is_correct) topicMap[attempt.topic].correct += 1;
    topicMap[attempt.topic].times.push(attempt.time_taken_ms);
  });

  return Object.entries(topicMap).map(([topic, stats]) => ({
    topic,
    accuracy: stats.total > 0 ? stats.correct / stats.total : 0,
    attempts: stats.total,
    avg_time_ms: Math.round(stats.times.reduce((a, b) => a + b, 0) / stats.times.length),
  }));
}

// Get learning speed from real data (attempts per day)
export async function getLearningSpeed(userId) {
  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error || !data || data.length === 0) return [];

  // Group attempts by day
  const dayMap = {};
  data.forEach((attempt) => {
    const date = new Date(attempt.created_at).toLocaleDateString("en-US", { weekday: "short" });
    if (!dayMap[date]) dayMap[date] = { correct: 0, total: 0 };
    dayMap[date].total += 1;
    if (attempt.is_correct) dayMap[date].correct += 1;
  });

  return Object.entries(dayMap).map(([date, stats]) => ({
    date,
    questions_per_min: parseFloat((stats.total / 5).toFixed(1)),
    accuracy: Math.round((stats.correct / stats.total) * 100),
  }));
}

// Get streak from real data
export async function getStreak(userId) {
  const { data, error } = await supabase
    .from("quiz_attempts")
    .select("created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !data || data.length === 0) {
    return { current_streak: 0, longest_streak: 0 };
  }

  // Get unique days studied
  const days = [...new Set(
    data.map((a) => new Date(a.created_at).toDateString())
  )];

  // Count consecutive days from today
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < days.length; i++) {
    const day = new Date(days[i]);
    const diff = Math.round((today - day) / (1000 * 60 * 60 * 24));
    if (diff === i) streak++;
    else break;
  }

  return { current_streak: streak, longest_streak: Math.max(streak, days.length) };
}

// Get weak topics (accuracy below 70%)
export async function getWeakTopics(userId) {
  const topics = await getTopicPerformance(userId);
  return topics
    .filter((t) => t.accuracy < 0.7)
    .sort((a, b) => a.accuracy - b.accuracy)
    .map((t) => t.topic);
}

// Get accuracy trend
export async function getAccuracyTrend(userId) {
  return getLearningSpeed(userId);
}