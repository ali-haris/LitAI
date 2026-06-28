import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { ChevronDown, ChevronUp, CheckCircle, XCircle, MinusCircle, ChevronLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

export const QuizResult: React.FC = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [expandedQ, setExpandedQ] = useState<string | null>(null);

  useEffect(() => {
    const fetchResults = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // 1. Fetch latest attempt
      const attRes = await fetch(`${import.meta.env.VITE_API_URL}/student/quizzes/${quizId}/attempts`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (attRes.ok) {
        const attempts = await attRes.json();
        setAttempt(attempts[0]); // most recent
      }

      // 2. Fetch full questions with explanations and answers securely from the backend
      const qsRes = await fetch(`${import.meta.env.VITE_API_URL}/student/quizzes/${quizId}/results`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (qsRes.ok) {
        const data = await qsRes.json();
        setQuestions(data.questions);
      }
    };
    fetchResults();
  }, [quizId]);

  if (!attempt || questions.length === 0) return null;

  const scoreColor = attempt.score >= 80 ? 'var(--accent-green)' : attempt.score >= 60 ? 'var(--accent-orange)' : 'var(--accent-red)';
  const circleCircumference = 2 * Math.PI * 60;
  const strokeDashoffset = circleCircumference - (attempt.score / 100) * circleCircumference;

  // Stats
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  
  const subtopicMap: Record<string, { correct: number; total: number }> = {};

  questions.forEach(q => {
    const subt = q.subtopic || 'General';
    if (!subtopicMap[subt]) {
      subtopicMap[subt] = { correct: 0, total: 0 };
    }
    subtopicMap[subt].total += 1;

    const qIdStr = strToUUIDOrString(q.id);
    const ans = attempt.answers[qIdStr];
    if (ans === undefined) {
      skippedCount++;
    } else if (ans === q.correct_answer) {
      correctCount++;
      subtopicMap[subt].correct += 1;
    } else {
      wrongCount++;
    }
  });

  const radarData = Object.entries(subtopicMap).map(([subt, stats]) => ({
    subtopic: subt,
    score: Math.round((stats.correct / stats.total) * 100),
  }));

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] p-4 md:p-8 flex flex-col items-center max-w-4xl mx-auto w-full">
      <button onClick={() => navigate('/student/quizzes')} className="flex items-center text-[var(--accent)] mb-8 self-start">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Quizzes</span>
      </button>

      <h1 className="text-[28px] font-bold mt-2 mb-12">Quiz Results</h1>

      {/* Score Ring */}
      <div className="relative w-48 h-48 mb-12">
        <svg className="w-full h-full transform -rotate-90">
          <circle cx="96" cy="96" r="60" stroke="var(--fill-tertiary)" strokeWidth="12" fill="transparent" />
          <motion.circle 
            cx="96" cy="96" r="60" 
            stroke={scoreColor} 
            strokeWidth="12" 
            fill="transparent"
            strokeLinecap="round"
            initial={{ strokeDashoffset: circleCircumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            style={{ strokeDasharray: circleCircumference }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span 
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="text-[48px] font-bold tracking-tighter"
            style={{ color: scoreColor }}
          >
            {attempt.score}%
          </motion.span>
        </div>
      </div>

      {/* Radar Chart */}
      {radarData.length > 0 && (
        <div className="w-full max-w-md bg-[var(--bg-secondary)] border border-[var(--separator)] rounded-[24px] p-6 mb-12 shadow-sm backdrop-blur-md">
          <h2 className="text-[17px] font-bold mb-4 text-center">Subtopic Performance</h2>
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="60%" data={radarData} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                <PolarGrid stroke="var(--separator)" />
                <PolarAngleAxis dataKey="subtopic" tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 500 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="var(--accent)"
                  fill="var(--accent)"
                  fillOpacity={0.2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Breakdown */}
      <div className="grid grid-cols-3 gap-4 w-full max-w-md mb-12">
        <div className="flex flex-col items-center p-4 bg-[var(--bg-secondary)] rounded-[16px]">
          <CheckCircle className="text-[var(--accent-green)] mb-2" size={28} />
          <span className="text-[22px] font-bold">{correctCount}</span>
          <span className="text-[12px] text-[var(--text-secondary)]">Correct</span>
        </div>
        <div className="flex flex-col items-center p-4 bg-[var(--bg-secondary)] rounded-[16px]">
          <XCircle className="text-[var(--accent-red)] mb-2" size={28} />
          <span className="text-[22px] font-bold">{wrongCount}</span>
          <span className="text-[12px] text-[var(--text-secondary)]">Wrong</span>
        </div>
        <div className="flex flex-col items-center p-4 bg-[var(--bg-secondary)] rounded-[16px]">
          <MinusCircle className="text-[var(--text-secondary)] mb-2" size={28} />
          <span className="text-[22px] font-bold">{skippedCount}</span>
          <span className="text-[12px] text-[var(--text-secondary)]">Skipped</span>
        </div>
      </div>

      {/* Buttons */}
      <div className="w-full max-w-md flex flex-col gap-3 mb-12">
        {attempt.score < 80 && (
          <Button 
            variant="primary" 
            className="w-full bg-gradient-to-r from-[var(--accent)] to-purple-600 border-none text-white"
            onClick={() => navigate('/student/dashboard')}
          >
            View Learning Path
          </Button>
        )}
        <Button variant="secondary" className="w-full" onClick={() => navigate('/student/quizzes')}>
          Back to Quizzes
        </Button>
      </div>

      {/* Explanations */}
      <div className="w-full max-w-2xl flex flex-col gap-4 pb-20">
        <h2 className="text-[22px] font-bold mb-2">Review Questions</h2>
        {questions.map((q, idx) => {
          const qIdStr = strToUUIDOrString(q.id);
          const studentAns = attempt.answers[qIdStr];
          const isCorrect = studentAns === q.correct_answer;
          const isSkipped = studentAns === undefined;
          const isExpanded = expandedQ === q.id;

          return (
            <div key={q.id} className="bg-[var(--bg-secondary)] rounded-[16px] overflow-hidden">
              <button 
                className="w-full p-4 flex items-center justify-between text-left"
                onClick={() => setExpandedQ(isExpanded ? null : q.id)}
              >
                <div className="flex items-center gap-3">
                  {isSkipped ? (
                    <MinusCircle className="text-[var(--text-secondary)] shrink-0" size={20} />
                  ) : isCorrect ? (
                    <CheckCircle className="text-[var(--accent-green)] shrink-0" size={20} />
                  ) : (
                    <XCircle className="text-[var(--accent-red)] shrink-0" size={20} />
                  )}
                  <span className="text-[15px] font-semibold line-clamp-1">Q{idx + 1}. {q.question_text}</span>
                </div>
                {isExpanded ? <ChevronUp size={20} className="text-[var(--text-secondary)]" /> : <ChevronDown size={20} className="text-[var(--text-secondary)]" />}
              </button>
              
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-[var(--separator)] pt-4">
                  <p className="text-[15px] mb-4">{q.question_text}</p>
                  <div className="flex flex-col gap-2 mb-4">
                    {q.options.map((opt: string, oIdx: number) => {
                      let bgClass = "bg-[var(--fill-secondary)] border-transparent";
                      if (oIdx === q.correct_answer) {
                        bgClass = "bg-[var(--accent-green)]/15 border-[var(--accent-green)] text-[var(--accent-green)]";
                      } else if (oIdx === studentAns) {
                        bgClass = "bg-[var(--accent-red)]/10 border-[var(--accent-red)] text-[var(--accent-red)]";
                      }
                      
                      return (
                        <div key={oIdx} className={`p-3 rounded-[12px] border ${bgClass} text-[15px]`}>
                          {String.fromCharCode(65 + oIdx)}. {opt}
                          {oIdx === studentAns && " (Your Answer)"}
                        </div>
                      );
                    })}
                  </div>
                  <div className="p-4 bg-[var(--fill-tertiary)] rounded-[12px]">
                    <span className="font-semibold text-[13px] text-[var(--text-secondary)] uppercase tracking-wider mb-1 block">Explanation</span>
                    <p className="text-[15px] text-[var(--text-primary)]">{q.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

function strToUUIDOrString(id: any): string {
  return String(id);
}
