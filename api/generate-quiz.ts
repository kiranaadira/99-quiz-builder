interface VercelRequest {
  method?: string;
  body?: unknown;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

type GenerationMode = 'topic' | 'rag_context';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: string;
  category: string;
  sourceCitation?: string;
}

interface GeneratedQuiz {
  quizTitle: string;
  summary: string;
  targetRole: string;
  mode: GenerationMode;
  questions: QuizQuestion[];
}

interface RawGeminiQuestion {
  id?: number;
  question?: string;
  options?: string[];
  correctIndex?: number;
  correctAnswerIndex?: number;
  explanation?: string;
  difficulty?: string;
  category?: string;
  sourceCitation?: string;
}

interface RawGeminiQuiz {
  quizTitle?: string;
  summary?: string;
  targetRole?: string;
  mode?: GenerationMode;
  questions?: RawGeminiQuestion[];
}

const SYSTEM_PROMPT = `You are a Senior Learning & Development (L&D) Specialist and PropTech Subject Matter Expert at 99 Group (parent company of Rumah123 and 99.co).
Your task is to design high-signal, scenario-based employee training quizzes tailored to 99 Group's real estate marketplace operations, KPR/mortgage workflows, agent services, product policies, and PropTech industry standards (current year: 2026).

STRICT DESIGN RULES:
1. Question Quality & Temporal Context: Avoid trivial rote memorization. Craft realistic workplace scenarios, edge-case policy checks, and applied decision-making questions relevant to the requested role/department. Always anchor industry context in 2026 unless the user explicitly specifies another year.
2. Realistic Distractor Engineering: Every question MUST have exactly 4 distinct options (index 0 to 3) of similar length and professional tone. All 3 wrong options must represent plausible operational misconceptions or partial/outdated practices—NEVER use absurd, unethical, or obviously fake "joke" answers.
3. Answer Position Randomization: Strictly vary "correctIndex" unpredictably across 0, 1, 2, and 3 across the question set. Do NOT place the majority of correct answers at index 1 (Option B).
4. Explanations: Provide a clear, actionable 2-3 sentence explanation detailing WHY the correct answer is right and WHY the key distractors are suboptimal or incorrect.
5. Grounding & Citations:
   - If mode is "rag_context": Generate questions STRICTLY from the provided Reference Knowledge Base. Do not introduce external facts that contradict or go beyond the text. Populate "sourceCitation" with the exact section title or key phrase from the text that supports the answer.
   - If mode is "topic": Use accurate Indonesian & Southeast Asian PropTech / 99 Group domain knowledge. Populate "sourceCitation" with "99 Group Domain Knowledge".
6. Language Alignment: Follow the requested output language ("English" or "Bahasa Indonesia"), using clear, professional real estate/PropTech business terminology common at 99 Group (e.g., KPR, Listing, Agent, Leads, SLA).
7. Output Format: Return ONLY valid JSON matching the required schema.`;

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['quizTitle', 'summary', 'targetRole', 'mode', 'questions'],
  properties: {
    quizTitle: {
      type: 'STRING',
      description: 'Concise, professional title for the employee assessment quiz.',
    },
    summary: {
      type: 'STRING',
      description: 'Brief 1-2 sentence overview of what this assessment evaluates.',
    },
    targetRole: {
      type: 'STRING',
      description: 'Target role or department for this quiz.',
    },
    mode: {
      type: 'STRING',
      description: 'Either "topic" or "rag_context".',
    },
    questions: {
      type: 'ARRAY',
      description: 'List of generated multiple-choice questions.',
      items: {
        type: 'OBJECT',
        required: [
          'id',
          'question',
          'options',
          'correctIndex',
          'explanation',
          'difficulty',
          'category',
        ],
        properties: {
          id: {
            type: 'INTEGER',
            description: '1-based sequential question number.',
          },
          question: {
            type: 'STRING',
            description: 'Clear, well-structured question or workplace scenario.',
          },
          options: {
            type: 'ARRAY',
            description: 'Exactly 4 distinct, plausible answer choices.',
            items: { type: 'STRING' },
          },
          correctIndex: {
            type: 'INTEGER',
            description:
              'Zero-based index (0, 1, 2, or 3) of the single correct option, randomized across questions.',
          },
          explanation: {
            type: 'STRING',
            description: 'Detailed rationale explaining the correct answer and key misconceptions.',
          },
          difficulty: {
            type: 'STRING',
            description: 'Question difficulty: Beginner, Intermediate, or Advanced.',
          },
          category: {
            type: 'STRING',
            description: 'Sub-topic or competency tag (e.g., KPR Policy, Listing Verification, SLA).',
          },
          sourceCitation: {
            type: 'STRING',
            description:
              'Exact section/snippet from reference text (in rag_context mode) or domain reference.',
          },
        },
      },
    },
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(500).json({
      error: 'Server configuration error: GEMINI_API_KEY is missing in environment variables.',
    });
    return;
  }

  try {
    const rawAny = (
      typeof req.body === 'string' ? JSON.parse(req.body) : (req.body ?? {})
    ) as Record<string, unknown>;

    const mode: GenerationMode = rawAny.mode === 'rag_context' ? 'rag_context' : 'topic';
    const topic = typeof rawAny.topic === 'string' ? rawAny.topic.trim() : '';

    const reservedKeys = new Set([
      'mode',
      'topic',
      'role',
      'department',
      'language',
      'difficulty',
      'questionCount',
    ]);
    const explicitRef =
      rawAny.referenceContext ??
      rawAny.referenceText ??
      rawAny.contextText ??
      rawAny.documentText ??
      rawAny.context ??
      rawAny.brief ??
      rawAny.sourceText;

    let referenceText = typeof explicitRef === 'string' ? explicitRef.trim() : '';

    if (!referenceText) {
      for (const [key, val] of Object.entries(rawAny)) {
        if (
          !reservedKeys.has(key) &&
          typeof val === 'string' &&
          val.trim().length > referenceText.length
        ) {
          referenceText = val.trim();
        }
      }
    }

    const rawRole =
      typeof rawAny.role === 'string' && rawAny.role.trim()
        ? rawAny.role.trim()
        : typeof rawAny.department === 'string' && rawAny.department.trim()
          ? rawAny.department.trim()
          : 'Junior Property Advisor';

    const language =
      typeof rawAny.language === 'string' && rawAny.language.trim()
        ? rawAny.language.trim()
        : 'English';

    const difficulty =
      typeof rawAny.difficulty === 'string' && rawAny.difficulty.trim()
        ? rawAny.difficulty.trim()
        : 'Mixed';

    const parsedCount = Number(rawAny.questionCount);
    const questionCount = Number.isFinite(parsedCount)
      ? Math.min(15, Math.max(3, Math.round(parsedCount)))
      : 5;

    if (mode === 'topic' && !topic) {
      res.status(400).json({ error: 'Topic is required when generating in Topic-Based mode.' });
      return;
    }

    if (mode === 'rag_context' && referenceText.length < 40) {
      res.status(400).json({
        error: `Reference document text is too short (received ${referenceText.length} chars; keys: ${Object.keys(rawAny).join(', ')}).`,
      });
      return;
    }

    const userPrompt =
      mode === 'rag_context'
        ? [
            `Generate a ${questionCount}-question employee assessment quiz strictly grounded in the Reference Knowledge Base below.`,
            `Topic / Module: ${topic || '99 Group Reference Assessment'}`,
            `Target Role: ${rawRole}`,
            `Difficulty Level: ${difficulty}`,
            `Output Language: ${language}`,
            `Mode: rag_context`,
            `Important: Randomize correctIndex evenly across 0, 1, 2, and 3, and craft plausible distractors.`,
            ``,
            `=== REFERENCE KNOWLEDGE BASE ===`,
            referenceText.slice(0, 24000),
            `=== END OF REFERENCE KNOWLEDGE BASE ===`,
          ].join('\n')
        : [
            `Generate a ${questionCount}-question employee assessment quiz for 99 Group / Rumah123 (2026 standards).`,
            `Topic / Focus Area: ${topic}`,
            `Target Role: ${rawRole}`,
            `Difficulty Level: ${difficulty}`,
            `Output Language: ${language}`,
            `Mode: topic`,
            `Important: Randomize correctIndex evenly across 0, 1, 2, and 3, and craft plausible operational distractors.`,
          ].join('\n');

    const models = ['gemini-3.5-flash-lite', 'gemini-3.6-flash'];
    let geminiResponse: Response | null = null;
    let lastErrorText = '';

    for (const model of models) {
      const endpoint =
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=` +
        encodeURIComponent(apiKey);

      const resAttempt = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: mode === 'rag_context' ? 0.25 : 0.5,
            responseMimeType: 'application/json',
            responseSchema: GEMINI_RESPONSE_SCHEMA,
          },
        }),
      });

      if (resAttempt.ok) {
        geminiResponse = resAttempt;
        break;
      }

      lastErrorText = `(${model} - HTTP ${resAttempt.status}): ${await resAttempt.text()}`;
    }

    if (!geminiResponse) {
      res.status(502).json({
        error: `Gemini API Error ${lastErrorText}`,
      });
      return;
    }

    const rawResult = (await geminiResponse.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText = rawResult.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      res.status(502).json({
        error: 'Gemini returned an empty response payload. Please try again.',
      });
      return;
    }

    const cleanedJson = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    const parsedQuiz = JSON.parse(cleanedJson) as RawGeminiQuiz;

    if (!Array.isArray(parsedQuiz.questions) || parsedQuiz.questions.length === 0) {
      res.status(502).json({
        error: 'Model output did not contain valid quiz questions.',
      });
      return;
    }

    const normalizedQuestions: QuizQuestion[] = parsedQuiz.questions.map((q, idx) => {
      const safeOptions = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
      while (safeOptions.length < 4) {
        safeOptions.push(`Option ${safeOptions.length + 1}`);
      }

      const rawIdx =
        typeof q.correctIndex === 'number' ? q.correctIndex : q.correctAnswerIndex;
      const safeCorrectIdx =
        typeof rawIdx === 'number' && rawIdx >= 0 && rawIdx <= 3 ? rawIdx : 0;

      return {
        id: typeof q.id === 'number' ? q.id : idx + 1,
        question: String(q.question || '').trim(),
        options: safeOptions.map((opt) => String(opt).trim()),
        correctIndex: safeCorrectIdx,
        explanation: String(q.explanation || '').trim(),
        difficulty: String(q.difficulty || difficulty).trim(),
        category: String(q.category || rawRole).trim(),
        sourceCitation: q.sourceCitation
          ? String(q.sourceCitation).trim()
          : mode === 'topic'
            ? '99 Group Domain Knowledge'
            : undefined,
      };
    });

    const finalPayload: GeneratedQuiz = {
      quizTitle: String(parsedQuiz.quizTitle || `${rawRole} Assessment`).trim(),
      summary: String(
        parsedQuiz.summary ||
          `Scenario-based property knowledge assessment tailored for ${rawRole}.`
      ).trim(),
      targetRole: String(parsedQuiz.targetRole || rawRole).trim(),
      mode,
      questions: normalizedQuestions,
    };

    res.status(200).json(finalPayload);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(500).json({ error: `Failed to generate quiz: ${message}` });
  }
}