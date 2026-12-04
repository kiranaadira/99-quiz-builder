import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  FileText,
  HelpCircle,
  Layers,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  EmployeeRole,
  GeneratedQuiz,
  GenerationMode,
  QuizLanguage,
} from './types/quiz';

const PRESET_TOPICS = [
  'Top skills of a property agent in 2025',
  'Property Market updates in Jakarta',
  'KPR & SLIK OJK Approval Fundamentals',
  'Legal Due Diligence: SHM, HGB, and AJB',
];

const SAMPLE_RAG_CONTEXT = `99 Group / Rumah123 Internal Training Brief — Jabodetabek Market & KPR Advisory:
1. Search Trends: Tangerang holds the highest property search share in Greater Jakarta at 13.6%, narrowly ahead of South Jakarta at 13.5%, driven by transit access (KRL/MRT/toll roads), self-sustained township facilities, and competitive landed-house pricing.
2. KPR Qualification Rules: Banks evaluate Debt Service Ratio (DSR), typically capping total monthly debt installments (including active PayLater or vehicle loans) at 30% to 35% of verified monthly income.
3. SLIK OJK / BI Checking: Even small overdue balances (e.g., Rp 20,000–Rp 50,000 on digital credit) can trigger Collectibility 2 (DPK) flags. Advisors must remind buyers to settle arrears and obtain a Surat Keterangan Lunas (SKL) before applying for KPR.
4. Floating Rate Strategy: When promotional fixed-rate periods end and loans enter floating rates, homeowners can reduce monthly burdens via KPR Takeover (refinancing) to partner banks offering lower fixed-rate packages and free appraisal promos.`;

export default function App() {
  const [mode, setMode] = useState<GenerationMode>('topic');
  const [topic, setTopic] = useState<string>(PRESET_TOPICS[0]);
  const [role, setRole] = useState<EmployeeRole>('Junior Property Advisor');
  const [language, setLanguage] = useState<QuizLanguage>('English');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [referenceContext, setReferenceContext] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);

  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState<boolean>(false);

  const handleLoadSampleRag = () => {
    setMode('rag_context');
    setTopic('Rumah123 Jabodetabek Market & KPR Advisory Brief');
    setReferenceContext(SAMPLE_RAG_CONTEXT);
  };

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'topic' && !topic.trim()) {
      setError('Please enter a property industry topic.');
      return;
    }

    if (mode === 'rag_context' && referenceContext.trim().length < 50) {
      setError('Please paste at least 50 characters of reference material for RAG grounding.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim() || '99 Group Property Knowledge Assessment',
          role,
          mode,
          language,
          questionCount,
          referenceContext,
        }),
      });

      const rawText = await response.text();
      if (!rawText) {
        throw new Error(
          `Server returned an empty response (HTTP ${response.status}). If testing locally, run "npx vercel dev" instead of "npm run dev" so /api/generate-quiz runs.`
        );
      }

      let data: any;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          `Server returned non-JSON response (HTTP ${response.status}): ${rawText.slice(0, 140)}`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate quiz.');
      }

      setQuiz(data);
      setCurrentIdx(0);
      setSelectedAnswers({});
      setShowResults(false);
    } catch (err: any) {
      setError(err?.message || 'Unable to generate quiz. Check API configuration.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (optionIdx: number) => {
    if (showResults) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentIdx]: optionIdx }));
  };

  const calculateScore = () => {
    if (!quiz) return 0;
    return quiz.questions.reduce((acc, q, idx) => {
      return selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc;
    }, 0);
  };

  const resetBuilder = () => {
    setQuiz(null);
    setSelectedAnswers({});
    setCurrentIdx(0);
    setShowResults(false);
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Brand Header */}
      <header className="bg-blue-950 text-white border-b border-blue-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-amber-400 text-blue-950 p-2 rounded-xl font-bold">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight">99 Group Academy</span>
                <span className="text-xs bg-blue-800 text-amber-300 px-2 py-0.5 rounded-full font-medium">
                  Rumah123 • 99.co
                </span>
              </div>
              <p className="text-xs text-blue-200">
                AI-Powered Property Knowledge &amp; Employee Assessment Generator
              </p>
            </div>
          </div>

          {quiz && (
            <button
              onClick={resetBuilder}
              className="inline-flex items-center gap-1.5 text-xs font-medium bg-blue-900 hover:bg-blue-800 text-white px-3 py-2 rounded-lg transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Quiz
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
        {!quiz ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Configuration Form */}
            <form
              onSubmit={handleGenerateQuiz}
              className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6"
            >
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Configure Employee Assessment
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  Generate role-calibrated multiple-choice quizzes from any property industry topic or ground questions directly in internal 99 Group training briefs.
                </p>
              </div>

              {/* Generation Mode Switcher */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Generation Mode
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMode('topic')}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition ${
                      mode === 'topic'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Sparkles
                      className={`w-5 h-5 mt-0.5 shrink-0 ${
                        mode === 'topic' ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <div className="font-semibold text-sm text-slate-900">
                        Topic-Based Mode
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Generate scenario questions from any real estate topic.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('rag_context')}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition ${
                      mode === 'rag_context'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <FileText
                      className={`w-5 h-5 mt-0.5 shrink-0 ${
                        mode === 'rag_context' ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <div className="font-semibold text-sm text-slate-900">
                        Document RAG Mode
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Ground questions strictly in pasted Flash Reports or SOPs with citations.
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Topic Input */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Quiz Topic / Module Title
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder='e.g., "Top skills of a property agent in 2025"'
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {PRESET_TOPICS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setMode('topic');
                        setTopic(preset);
                      }}
                      className="text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 px-2.5 py-1 rounded-lg transition"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conditional RAG Context Input */}
              {mode === 'rag_context' && (
                <div className="space-y-2 bg-amber-50/60 border border-amber-200 rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-sm font-medium text-slate-800">
                      Reference Material / Internal Document Excerpt
                    </label>
                    <button
                      type="button"
                      onClick={handleLoadSampleRag}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Load Sample 99 Group Brief
                    </button>
                  </div>
                  <textarea
                    rows={5}
                    value={referenceContext}
                    onChange={(e) => setReferenceContext(e.target.value)}
                    placeholder="Paste Rumah123 Flash Report data, KPR bank guidelines, or sales SOP text here..."
                    className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-xs leading-relaxed focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              )}

              {/* Role, Language, Question Count */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Target Employee Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as EmployeeRole)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Junior Property Advisor">Junior Property Advisor</option>
                    <option value="Senior Agent & Consultant">Senior Agent &amp; Consultant</option>
                    <option value="Market & Mortgage Analyst">Market &amp; Mortgage Analyst</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Quiz Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as QuizLanguage)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="English">English</option>
                    <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Number of Questions
                  </label>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value={3}>3 Questions (Quick Check)</option>
                    <option value={5}>5 Questions (Standard)</option>
                    <option value={8}>8 Questions (Comprehensive)</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 px-4 rounded-xl shadow-sm transition flex items-center justify-center gap-2 text-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Role-Calibrated Quiz...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate Employee Quiz
                  </>
                )}
              </button>
            </form>

            {/* Right Sidebar: Architecture & Quick Demo */}
            <aside className="space-y-4">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-3">
                <div className="flex items-center gap-2 text-blue-950 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5 text-blue-600" />
                  <span>Built-in Quality Guardrails</span>
                </div>
                <ul className="text-xs text-slate-600 space-y-2.5 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <Layers className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>
                      <strong>Structured JSON Schema:</strong> Enforces 4 mutually exclusive options, valid answer index bounds, and detailed rationales.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>RAG Context Grounding:</strong> Prevents hallucinated KPR or tax stats by anchoring answers to pasted 99 Group source briefs.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Role Calibration:</strong> Adapts scenario depth for Junior Advisors, Senior Consultants, or Market Analysts.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-blue-950 to-blue-900 text-white rounded-2xl p-5 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  1-Click Evaluator Test
                </div>
                <p className="text-xs text-blue-100 leading-relaxed">
                  Want to test RAG grounding immediately? Load our pre-filled Rumah123 Market &amp; KPR Advisory brief and generate a citation-backed quiz.
                </p>
                <button
                  type="button"
                  onClick={handleLoadSampleRag}
                  className="w-full bg-amber-400 hover:bg-amber-300 text-blue-950 font-semibold text-xs py-2.5 px-3 rounded-xl transition"
                >
                  Load Sample 99 Group Brief
                </button>
              </div>
            </aside>
          </div>
        ) : !showResults ? (
          /* Active Quiz Player */
          <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs text-amber-300 font-semibold uppercase tracking-wider">
                  {quiz.targetRole} •{' '}
                  {quiz.mode === 'rag_context' ? 'RAG Grounded' : 'Topic Assessment'}
                </span>
                <h2 className="text-base font-bold mt-0.5">{quiz.quizTitle}</h2>
              </div>
              <span className="text-xs bg-slate-800 px-3 py-1 rounded-full font-medium">
                Question {currentIdx + 1} of {quiz.questions.length}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-100 h-1.5">
              <div
                className="bg-blue-600 h-1.5 transition-all duration-300"
                style={{
                  width: `${((currentIdx + 1) / quiz.questions.length) * 100}%`,
                }}
              />
            </div>

            <div className="p-6 space-y-6">
              <div>
                <span className="inline-block text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md mb-2">
                  {quiz.questions[currentIdx].category}
                </span>
                <h3 className="text-lg font-semibold text-slate-900 leading-snug">
                  {quiz.questions[currentIdx].question}
                </h3>
              </div>

              <div className="space-y-3">
                {quiz.questions[currentIdx].options.map((opt, optIdx) => {
                  const isSelected = selectedAnswers[currentIdx] === optIdx;
                  const letter = ['A', 'B', 'C', 'D'][optIdx];
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelectOption(optIdx)}
                      className={`w-full text-left p-4 rounded-xl border transition flex items-start gap-3 ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm text-slate-800 leading-relaxed">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40"
                >
                  Previous
                </button>

                {currentIdx < quiz.questions.length - 1 ? (
                  <button
                    type="button"
                    disabled={selectedAnswers[currentIdx] === undefined}
                    onClick={() => setCurrentIdx((i) => i + 1)}
                    className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                  >
                    Next Question
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={Object.keys(selectedAnswers).length < quiz.questions.length}
                    onClick={() => setShowResults(true)}
                    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition"
                  >
                    Submit Assessment
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Diagnostic Scorecard & Detailed Explanations */
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="bg-amber-100 text-amber-600 p-3.5 rounded-2xl">
                  <Trophy className="w-8 h-8" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Assessment Complete
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">{quiz.quizTitle}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{quiz.summary}</p>
                </div>
              </div>

              <div className="text-right">
                <div className="text-3xl font-extrabold text-blue-600">
                  {calculateScore()} / {quiz.questions.length}
                </div>
                <div className="text-xs text-slate-500">
                  {Math.round((calculateScore() / quiz.questions.length) * 100)}% Accuracy
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {quiz.questions.map((q, idx) => {
                const userChoice = selectedAnswers[idx];
                const isCorrect = userChoice === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        {isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                        )}
                        <span className="text-xs font-semibold text-slate-500">
                          Question {idx + 1} • {q.category}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          isCorrect
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900">{q.question}</p>

                    <div className="grid grid-cols-1 gap-2 text-xs">
                      {q.options.map((opt, optIdx) => {
                        const isRightOpt = optIdx === q.correctIndex;
                        const isUserOpt = optIdx === userChoice;
                        let style = 'bg-slate-50 border-slate-200 text-slate-700';
                        if (isRightOpt) {
                          style = 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium';
                        } else if (isUserOpt && !isRightOpt) {
                          style = 'bg-red-50 border-red-300 text-red-900';
                        }
                        return (
                          <div key={optIdx} className={`p-2.5 rounded-lg border ${style}`}>
                            <strong>{['A', 'B', 'C', 'D'][optIdx]}.</strong> {opt}
                          </div>
                        );
                      })}
                    </div>

                    <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3 text-xs text-slate-700 space-y-1">
                      <div>
                        <strong className="text-blue-950">Explanation:</strong> {q.explanation}
                      </div>
                      <div className="text-blue-700">
                        <strong>Source Grounding:</strong> {q.sourceCitation}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}