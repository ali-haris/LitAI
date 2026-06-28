import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ChevronRight } from 'lucide-react';

export const TeacherDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setIsLoading(false);
        return;
      }
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/teacher/students/stats`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        if (res.ok) {
          setStats(await res.json());
        }
      } catch (e) {
        console.error("Failed to load teacher stats", e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="p-8 text-center text-[var(--text-secondary)]">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen pb-24">
      <div className="flex flex-col gap-1 mb-8">
        <h1 className="text-[34px] font-bold">Dashboard</h1>
        <p className="text-[16px] text-[var(--text-secondary)]">
          Manage your classes, approve student registrations, and monitor quiz progress.
        </p>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card variant="glass" className="p-4 flex flex-col hover:border-white/40 cursor-pointer" onClick={() => navigate('/teacher/students')}>
          <div className="text-[28px] font-bold">{stats?.total_students || 0}</div>
          <div className="text-[13px] text-[var(--text-secondary)]">Total Students</div>
        </Card>
        <Card variant="glass" className="p-4 flex flex-col border-orange-500/20 hover:border-orange-500/40 cursor-pointer" onClick={() => navigate('/teacher/students')}>
          <div className="text-[28px] font-bold text-[var(--accent-orange)]">{stats?.pending_approvals || 0}</div>
          <div className="text-[13px] text-[var(--text-secondary)]">Pending Approvals</div>
        </Card>
        <Card variant="glass" className="p-4 flex flex-col hover:border-white/40 cursor-pointer" onClick={() => navigate('/teacher/topics')}>
          <div className="text-[28px] font-bold">{stats?.total_topics || 0}</div>
          <div className="text-[13px] text-[var(--text-secondary)]">Total Topics</div>
        </Card>
        <Card variant="glass" className="p-4 flex flex-col hover:border-white/40 cursor-pointer" onClick={() => navigate('/teacher/topics')}>
          <div className="text-[28px] font-bold text-[var(--accent-purple)]">{stats?.quizzes_published || 0}</div>
          <div className="text-[13px] text-[var(--text-secondary)]">Quizzes Published</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Recent Attempts */}
        <div className="md:col-span-2">
          <h2 className="text-[22px] font-bold mb-4">Recent Student Activity</h2>
          {!stats?.recent_attempts || stats.recent_attempts.length === 0 ? (
            <div className="bg-[var(--bg-secondary)]/50 border border-[var(--separator)] rounded-[16px] p-8 text-center text-[var(--text-secondary)]">
              No recent quiz attempts. Share your quizzes with students to see their activity.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {stats.recent_attempts.map((attempt: any, idx: number) => (
                <div 
                  key={idx} 
                  className="bg-[var(--bg-secondary)] border border-[var(--separator)] rounded-[14px] p-4 flex justify-between items-center hover:bg-[var(--fill-secondary)] transition-colors cursor-pointer"
                  onClick={() => navigate(`/teacher/students/${attempt.student_id}`)}
                >
                  <div>
                    <h4 className="font-semibold text-[15px] text-[var(--text-primary)]">
                      {attempt.profiles?.name || 'Student'}
                    </h4>
                    <span className="text-[12px] text-[var(--text-secondary)]">
                      took {attempt.quizzes?.title || 'Quiz'}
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

        {/* Quick Actions */}
        <div>
          <h2 className="text-[22px] font-bold mb-4">Quick Actions</h2>
          <Card variant="glass" className="p-4 flex flex-col gap-3">
            <Button onClick={() => navigate('/teacher/topics')} className="w-full text-center">
              View Topics & Quizzes
            </Button>
            <Button variant="secondary" onClick={() => navigate('/teacher/students')} className="w-full text-center">
              Manage Registrations
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};
export default TeacherDashboard;
