export type EmployeeRole =
  | 'Junior Property Advisor'
  | 'Senior Agent & Consultant'
  | 'Market & Mortgage Analyst';

export type GenerationMode = 'topic' | 'rag_context';

export type QuizLanguage = 'English' | 'Bahasa Indonesia';

export interface QuizQuestion {
  id: string;
  category: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  sourceCitation: string;
}

export interface GeneratedQuiz {
  quizTitle: string;
  targetRole: EmployeeRole;
  mode: GenerationMode;
  summary: string;
  questions: QuizQuestion[];
}

export interface QuizRequestPayload {
  topic: string;
  role: EmployeeRole;
  mode: GenerationMode;
  language: QuizLanguage;
  questionCount: number;
  referenceContext?: string;
}

export function validateQuizPayload(raw: unknown): GeneratedQuiz {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Malformed JSON root returned by model.');
  }

  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.questions) || data.questions.length === 0) {
    throw new Error('Quiz payload contains zero valid questions.');
  }

  const sanitizedQuestions: QuizQuestion[] = data.questions.map((item, idx) => {
    const q = item as Record<string, unknown>;
    const options = Array.isArray(q.options) ? q.options.map(String) : [];

    if (options.length !== 4) {
      throw new Error(`Question ${idx + 1} must have exactly 4 options.`);
    }

    const correctIndex = Number(q.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      throw new Error(`Question ${idx + 1} has an out-of-range correctIndex (${correctIndex}).`);
    }

    return {
      id: String(q.id || `q-${idx + 1}`),
      category: String(q.category || 'Property Knowledge'),
      question: String(q.question || '').trim(),
      options: [options[0], options[1], options[2], options[3]],
      correctIndex,
      explanation: String(q.explanation || '').trim(),
      sourceCitation: String(q.sourceCitation || '99 Group Domain Knowledge Base').trim(),
    };
  });

  return {
    quizTitle: String(data.quizTitle || '99 Group Property Knowledge Assessment'),
    targetRole: (data.targetRole as EmployeeRole) || 'Junior Property Advisor',
    mode: (data.mode as GenerationMode) || 'topic',
    summary: String(data.summary || ''),
    questions: sanitizedQuestions,
  };
}