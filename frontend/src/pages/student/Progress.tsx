import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Card } from '../../components/ui/Card';
import { Trophy, MessageSquare, Calendar, Award, CheckCircle, ChevronLeft } from 'lucide-react';

interface QuizAttempt {
  id: string;
  quiz_id: string;
  score: number;
  attempt_number: number;
  submitted_at: string;
  quizzes: {
    title: string;
    topics?: {
      name: string;
    }
  }
}

interface PromptAttempt {
  id: string;
  prompt_text: string;
  overall_score: number;
  created_at: string;
}

export const Progress: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [promptHistory, setPromptHistory] = useState<PromptAttempt[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProgressData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setIsLoading(false);
        return;
      }

      try {
        // 1. Fetch overall stats
        const statsRes = await fetch(`${import.meta.env.VITE_API_URL}/student/stats`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData);
          setQuizAttempts(statsData.recent_attempts || []);
        }

        // 2. Fetch prompt lab history
        const promptRes = await fetch(`${import.meta.env.VITE_API_URL}/student/prompt-lab/history`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        if (promptRes.ok) {
          setPromptHistory(await promptRes.json());
        }
      } catch (e) {
        console.error("Failed to load progress data", e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProgressData();
  }, []);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-[var(--accent-green)]';
    if (score >= 60) return 'text-[var(--accent-orange)]';
    return 'text-[var(--accent-red)]';
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center text-[var(--text-secondary)]">
        Loading progress metrics...
      </div>
    );
  }

  // Calculate Average Prompt Score
  const avgPromptScore = promptHistory.length > 0
    ? Math.round(promptHistory.reduce((acc, h) => acc + h.overall_score, 0) / promptHistory.length)
    : 0;

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto flex flex-col gap-8 pb-24">
      <button onClick={() => navigate('/student/dashboard')} className="flex items-center text-[var(--accent)] mb-2 self-start">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Dashboard</span>
      </button>

      <div className="flex flex-col gap-1">
        <h1 className="text-[34px] font-bold tracking-tight">Your Progress 📈</h1>
        <p className="text-[16px] text-[var(--text-secondary)]">
          Trace your performance growth across quizzes and prompt engineering.
        </p>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card variant="glass" className="p-4">
          <Trophy className="text-[var(--accent)] mb-2" size={20} />
          <div className="text-[24px] font-extrabold">{stats?.average_score || 0}%</div>
          <div className="text-[12px] text-[var(--text-secondary)] mt-1">Quiz Average</div>
        </Card>
        <Card variant="glass" className="p-4">
          <CheckCircle className="text-[var(--accent-green)] mb-2" size={20} />
          <div className="text-[24px] font-extrabold">{stats?.total_attempts || 0}</div>
          <div className="text-[12px] text-[var(--text-secondary)] mt-1">Quizzes Completed</div>
        </Card>
        <Card variant="glass" className="p-4">
          <Award className="text-[var(--accent-purple)] mb-2" size={20} />
          <div className="text-[24px] font-extrabold">{avgPromptScore}%</div>
          <div className="text-[12px] text-[var(--text-secondary)] mt-1">Prompt Avg Score</div>
        </Card>
        <Card variant="glass" className="p-4">
          <MessageSquare className="text-[var(--accent-orange)] mb-2" size={20} />
          <div className="text-[24px] font-extrabold">{promptHistory.length}</div>
          <div className="text-[12px] text-[var(--text-secondary)] mt-1">Prompts Evaluated</div>
        </Card>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Quiz attempts history */}
        <div className="w-full md:w-1/2 flex flex-col gap-4">
          <h2 className="text-[20px] font-bold">Quiz Performance</h2>
          {quizAttempts.length === 0 ? (
            <div className="text-center py-10 bg-[var(--bg-secondary)]/30 rounded-[16px] border border-[var(--separator)] text-[var(--text-secondary)] text-[14px]">
              No quiz attempts logged.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {quizAttempts.map((attempt) => (
                <div key={attempt.id} className="bg-[var(--bg-secondary)]/50 border border-[var(--separator)] rounded-[14px] p-4 flex justify-between items-center">
                  <div>
                    <h4 className="font-semibold text-[14px] text-[var(--text-primary)]">
                      {attempt.quizzes?.title}
                    </h4>
                    <span className="text-[11px] text-[var(--text-tertiary)] flex items-center gap-1 mt-1">
                      <Calendar size={12} />
                      {new Date(attempt.submitted_at).toLocaleDateString()} (Attempt #{attempt.attempt_number})
                    </span>
                  </div>
                  <span className={`text-[16px] font-bold ${getScoreColor(attempt.score)}`}>
                    {attempt.score}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Prompt Lab history */}
        <div className="w-full md:w-1/2 flex flex-col gap-4">
          <h2 className="text-[20px] font-bold">Prompt Sandbox Runs</h2>
          {promptHistory.length === 0 ? (
            <div className="text-center py-10 bg-[var(--bg-secondary)]/30 rounded-[16px] border border-[var(--separator)] text-[var(--text-secondary)] text-[14px]">
              No prompt runs evaluated yet.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {promptHistory.map((run) => (
                <div key={run.id} className="bg-[var(--bg-secondary)]/50 border border-[var(--separator)] rounded-[14px] p-4 flex justify-between items-center">
                  <div className="truncate flex-1 pr-4">
                    <h4 className="font-semibold text-[14px] text-[var(--text-primary)] truncate">
                      "{run.prompt_text}"
                    </h4>
                    <span className="text-[11px] text-[var(--text-tertiary)] flex items-center gap-1 mt-1">
                      <Calendar size={12} />
                      {new Date(run.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <span className={`text-[16px] font-bold ${getScoreColor(run.overall_score)}`}>
                    {run.overall_score}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default Progress;
