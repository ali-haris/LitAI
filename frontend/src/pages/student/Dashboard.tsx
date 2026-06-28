import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Brain, Sparkles, Trophy, MessageSquare, ChevronRight } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export const StudentDashboard: React.FC = () => {
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setIsLoading(false);
        return;
      }

      try {
        // 1. Fetch user profile (includes learning_path)
        const profileRes = await fetch(`${import.meta.env.VITE_API_URL}/users/me`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        if (profileRes.ok) {
          setProfile(await profileRes.json());
        }

        // 2. Fetch stats
        const statsRes = await fetch(`${import.meta.env.VITE_API_URL}/student/stats`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        if (statsRes.ok) {
          setStats(await statsRes.json());
        }
      } catch (e) {
        console.error("Failed to load student dashboard data", e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (isLoading) {
    return (
      <div className="p-8 text-center text-[var(--text-secondary)]">
        Loading student dashboard...
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto flex flex-col gap-8 pb-24">
      {/* Welcome Card */}
      <div className="flex flex-col gap-1">
        <h1 className="text-[34px] font-bold tracking-tight">
          Hello, {profile?.name || 'Student'}! 🚀
        </h1>
        <p className="text-[16px] text-[var(--text-secondary)]">
          Here is your literacy progress and active AI study paths.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-4">
        <Card variant="glass" className="p-4 flex flex-col items-center text-center">
          <Trophy className="text-[var(--accent)] mb-2" size={24} />
          <span className="text-[22px] font-bold">{stats?.average_score || 0}%</span>
          <span className="text-[12px] text-[var(--text-secondary)] mt-1">Average Score</span>
        </Card>
        <Card variant="glass" className="p-4 flex flex-col items-center text-center">
          <Brain className="text-[var(--accent-purple)] mb-2" size={24} />
          <span className="text-[22px] font-bold">{stats?.total_attempts || 0}</span>
          <span className="text-[12px] text-[var(--text-secondary)] mt-1">Quizzes Taken</span>
        </Card>
        <Card variant="glass" className="p-4 flex flex-col items-center text-center">
          <MessageSquare className="text-[var(--accent-orange)] mb-2" size={24} />
          <span className="text-[22px] font-bold">{stats?.total_prompts || 0}</span>
          <span className="text-[12px] text-[var(--text-secondary)] mt-1">Prompt Labs</span>
        </Card>
      </div>

      {/* AI Study Trail (Personalized Learning Path) */}
      <Card variant="glass" className="p-6 border-white/20 dark:border-white/5 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#007AFF]/5 to-[#AF52DE]/5 pointer-events-none" />
        <h2 className="text-[20px] font-bold mb-4 flex items-center gap-2 relative z-10">
          <Sparkles size={20} className="text-[var(--accent-purple)] animate-pulse" />
          AI Study Trail
        </h2>
        {profile?.learning_path ? (
          <div className="prose prose-invert max-w-none text-[15px] leading-relaxed relative z-10">
            <ReactMarkdown>{profile.learning_path}</ReactMarkdown>
          </div>
        ) : (
          <div className="text-[var(--text-secondary)] text-[15px] relative z-10 flex flex-col gap-4">
            <p>Your teacher hasn't generated a study trail for you yet.</p>
            <p className="text-[13px] text-[var(--text-tertiary)] italic">
              Tip: Complete a few quizzes in the "Quizzes" section so your teacher has performance data to generate your personalized study guide.
            </p>
            <Button variant="secondary" className="self-start h-10 px-4" onClick={() => navigate('/student/quizzes')}>
              Browse Quizzes
            </Button>
          </div>
        )}
      </Card>

      {/* Recent Activity */}
      <div>
        <h2 className="text-[20px] font-bold mb-4">Recent Quiz Attempts</h2>
        {!stats?.recent_attempts || stats.recent_attempts.length === 0 ? (
          <div className="text-center py-10 bg-[var(--bg-secondary)]/50 rounded-[16px] border border-[var(--separator)] text-[var(--text-secondary)] text-[15px]">
            You haven't completed any quizzes yet.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {stats.recent_attempts.map((attempt: any, idx: number) => (
              <div 
                key={idx} 
                className="bg-[var(--bg-secondary)] border border-[var(--separator)] rounded-[14px] p-4 flex justify-between items-center hover:bg-[var(--fill-secondary)] transition-colors cursor-pointer"
                onClick={() => navigate(`/student/quiz/${attempt.quiz_id}/start`)}
              >
                <div>
                  <h4 className="font-semibold text-[15px] text-[var(--text-primary)]">
                    {attempt.quizzes?.title || 'Quiz'}
                  </h4>
                  <span className="text-[12px] text-[var(--text-secondary)]">
                    Attempt #{attempt.attempt_number}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {new Date(attempt.submitted_at).toLocaleDateString()}
                  </span>
                  <span className={`text-[17px] font-bold ${
                    attempt.score >= 80 ? 'text-[var(--accent-green)]' : 
                    attempt.score >= 60 ? 'text-[var(--accent-orange)]' : 
                    'text-[var(--accent-red)]'
                  }`}>
                    {attempt.score}%
                  </span>
                  <ChevronRight size={16} className="text-[var(--text-quaternary)]" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default StudentDashboard;
