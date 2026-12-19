import { create } from "zustand";

const useStudyStore = create((set, get) => ({
  // Auth
  user: null,
  setUser: (user) => set({ user }),

  // Materials
  materials: [],
  setMaterials: (materials) => set({ materials }),
  addMaterial: (material) =>
    set((state) => ({ materials: [material, ...state.materials] })),

  // Active material (selected for quiz/flashcards)
  activeMaterial: null,
  setActiveMaterial: (material) => set({ activeMaterial: material }),

  // Flashcards
  flashcards: [],
  setFlashcards: (flashcards) => set({ flashcards }),

  // Quiz questions
  quizQuestions: [],
  setQuizQuestions: (quizQuestions) => set({ quizQuestions }),

  // Performance data from Hindsight
  topicPerformance: [],
  setTopicPerformance: (topicPerformance) => set({ topicPerformance }),

  learningSpeed: [],
  setLearningSpeed: (learningSpeed) => set({ learningSpeed }),

  streak: { current_streak: 0, longest_streak: 0 },
  setStreak: (streak) => set({ streak }),

  weakTopics: [],
  setWeakTopics: (weakTopics) => set({ weakTopics }),

  // AI insight text
  insight: "",
  setInsight: (insight) => set({ insight }),

  // Study plan
  studyPlan: [],
  setStudyPlan: (studyPlan) => set({ studyPlan }),

  // UI state
  loading: false,
  setLoading: (loading) => set({ loading }),

  // Computed: overall accuracy across all topics
  getOverallAccuracy: () => {
    const topics = get().topicPerformance;
    if (!topics.length) return 0;
    const avg = topics.reduce((sum, t) => sum + t.accuracy, 0) / topics.length;
    return Math.round(avg * 100);
  },

  // Computed: total cards mastered
  getMasteredCount: () => {
    return get().flashcards.filter((f) => f.mastered).length;
  },
}));

export default useStudyStore;