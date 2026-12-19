import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true,
});

// Generate quiz questions from material text
export async function generateQuiz(materialText, topic, difficulty = "medium") {
  const prompt = `
You are a university professor. Based on the following study material, generate 5 multiple-choice quiz questions.

Topic: ${topic}
Difficulty: ${difficulty}
Material:
"""
${materialText}
"""

Respond ONLY with a JSON array like this, no extra text:
[
  {
    "question": "...",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
    "answer": "A",
    "explanation": "..."
  }
]
`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.7,
  });

  const raw = response.choices[0].message.content;
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

// Generate flashcards from material
export async function generateFlashcards(materialText, count = 10) {
  const prompt = `
Generate ${count} flashcards from this study material.
Respond ONLY with a JSON array, no extra text:
[
  { "front": "Term or question", "back": "Definition or answer" }
]

Material:
"""
${materialText}
"""
`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.5,
  });

  const raw = response.choices[0].message.content;
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

// Explain a concept with streaming
export async function explainConcept(userMessage, chatHistory, weakTopics, onChunk) {
  const messages = [
    {
      role: "system",
      content: `You are an expert university tutor and teacher.
The student struggles with: ${weakTopics.join(", ") || "general concepts"}.

FORMAT RULES — always follow these strictly:

1. For SHORT questions (greetings, simple facts, yes/no):
   → Give a short direct answer in 1-3 sentences. No headers.

2. For CONCEPT explanations ("what is X", "explain X"):
   Use this structure:
   ## 📌 [Concept Name]
   **What it is:** one sentence definition
   
   **How it works:** 2-3 clear sentences
   
   **Real-world example:** one relatable analogy
   
   **Key points:**
   - point 1
   - point 2
   - point 3
   
   > 💡 **Bottom line:** one sentence summary

3. For STEP-BY-STEP processes ("how to do X", "steps for X"):
   Use numbered steps with bold titles:
   **Step 1: [Title]**
   explanation
   
   **Step 2: [Title]**
   explanation

4. For COMPARISONS ("difference between X and Y"):
   **X:**
   - key trait 1
   - key trait 2
   
   **Y:**
   - key trait 1
   - key trait 2
   
   > **Key difference:** one line

5. For MATH or CODE:
   Always use code blocks for formulas and code
   Explain each step clearly

6. For FILE/DOCUMENT questions:
   Start with a brief overview, then answer specifically

GENERAL RULES:
- Use **bold** for all important terms
- Keep language friendly and simple
- Use emojis only for section headers (📌 💡 📝 ⚡)
- Never write walls of text — use spacing and structure
- End long answers with a **Bottom line:** summary`,
    },
    ...chatHistory,
    { role: "user", content: userMessage },
  ];

  const stream = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages,
    stream: true,
    temperature: 0.7,
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content || "";
    if (text) onChunk(text);
  }
}

// Generate AI insight from performance data
export async function generateInsight(performanceData) {
  const prompt = `
Given this student performance data, write one specific and actionable study insight in 2-3 sentences.
Be direct and encouraging. Mention the weakest topic by name and suggest exactly what to do next.

Data: ${JSON.stringify(performanceData)}

Respond in plain text only, no bullet points or headers.
`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.6,
  });

  return response.choices[0].message.content;
}

// Generate a personalized study plan
export async function generateStudyPlan(topics, examDate, hoursPerDay, weakTopics) {
  const prompt = `
Create a day-by-day study plan for a university student preparing for an exam.

Exam date: ${examDate}
Available hours per day: ${hoursPerDay}
All topics: ${topics.join(", ")}
Weak topics to prioritize: ${weakTopics.join(", ") || "none specified"}

Rules:
- Prioritize weak topics early in the plan
- Mix session types: quiz, flashcard, review
- Each session should be 15-30 minutes
- Don't schedule more than the available hours per day

Respond ONLY with a JSON array, no extra text:
[
  {
    "day": "Monday",
    "date": "2025-03-24",
    "sessions": [
      { "topic": "...", "duration": 20, "type": "quiz" }
    ]
  }
]
`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.4,
  });

  const raw = response.choices[0].message.content;
  const clean = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}