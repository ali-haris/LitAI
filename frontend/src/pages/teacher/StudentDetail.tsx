import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useToast } from '../../components/ui/Toast';
import { ChevronLeft, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion } from 'framer-motion';

export const StudentDetail: React.FC = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  
  const [student, setStudent] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  
  const [learningPath, setLearningPath] = useState<string | null>(null);
  const [learningPathDraft, setLearningPathDraft] = useState<string | null>(null);
  const [isEditingDraft, setIsEditingDraft] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const handleStatusChange = async (newStatus: 'approved' | 'rejected') => {
    setIsUpdatingStatus(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/teacher/students/${studentId}/${newStatus}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        showToast('Success', `Student account ${newStatus}!`, 'success');
        setStudent((prev: any) => ({ ...prev, status: newStatus }));
      } else {
        throw new Error('Failed to update status');
      }
    } catch (e) {
      showToast('Error', 'Failed to update student account status.', 'error');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  useEffect(() => {
    const fetchStudentData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const res = await fetch(`${import.meta.env.VITE_API_URL}/teacher/students/${studentId}`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStudent(data.student);
        setStats(data.stats);
        setAttempts(data.recent_activity);
        if (data.student?.learning_path) {
          setLearningPath(data.student.learning_path);
        }
        if (data.student?.learning_path_draft) {
          setLearningPathDraft(data.student.learning_path_draft);
        }
      }
    };
    fetchStudentData();
  }, [studentId]);

  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/teacher/students/${studentId}/learning-path`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ learning_path_markdown: learningPathDraft })
      });
      if (res.ok) {
        showToast('Success', 'Draft saved successfully!', 'success');
        setIsEditingDraft(false);
      } else {
        throw new Error('Failed to save draft');
      }
    } catch (e) {
      showToast('Error', 'Failed to save learning path draft.', 'error');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleApprovePath = async () => {
    setIsApproving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/teacher/students/${studentId}/learning-path/approve`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLearningPath(data.learning_path);
        showToast('Success', 'Learning path approved and published to student dashboard!', 'success');
        setIsEditingDraft(false);
      } else {
        throw new Error('Failed to approve');
      }
    } catch (e) {
      showToast('Error', 'Failed to approve learning path.', 'error');
    } finally {
      setIsApproving(false);
    }
  };

  const handleRemoveStudent = async () => {
    if (!window.confirm(`Are you sure you want to remove ${student.name} from your class?`)) return;
    setIsRemoving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/teacher/students/${studentId}/remove`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        showToast('Student Removed', `${student.name} has been removed from your class.`, 'success');
        navigate('/teacher/dashboard');
      } else {
        throw new Error('Failed to remove student');
      }
    } catch (e) {
      showToast('Error', 'Failed to remove student.', 'error');
    } finally {
      setIsRemoving(false);
    }
  };

  const handleGeneratePath = async () => {
    setIsGenerating(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/teacher/students/${studentId}/learning-path`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setLearningPathDraft(data.learning_path_markdown);
        setIsEditingDraft(true);
        showToast('Success', 'Draft learning path generated!', 'success');
      } else {
        throw new Error('Failed to generate');
      }
    } catch (e) {
      showToast('Error', 'Could not generate learning path. Ensure the student has taken quizzes.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!student) return null;

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen pb-32">
      <button onClick={() => navigate(-1)} className="flex items-center text-[var(--accent)] mb-8">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Students</span>
      </button>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Left Column: Info & Stats */}
        <div className="w-full md:w-1/3 flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <div>
              <h1 className="text-[34px] font-bold leading-tight">{student.name}</h1>
              <p className="text-[15px] text-[var(--text-secondary)]">Student ID: {student.id.substring(0,8)}</p>
            </div>
            
            {student.status === 'pending' && (
              <Card variant="glass" className="p-4 flex flex-col gap-3 border-orange-500/25">
                <span className="text-[14px] font-semibold text-[var(--accent-orange)]">Account Pending Approval</span>
                <div className="flex gap-2">
                  <Button variant="primary" className="flex-1 h-9 text-[14px]" onClick={() => handleStatusChange('approved')} isLoading={isUpdatingStatus}>
                    Approve
                  </Button>
                  <Button variant="destructive" className="flex-1 h-9 text-[14px]" onClick={() => handleStatusChange('rejected')} isLoading={isUpdatingStatus}>
                    Reject
                  </Button>
                </div>
              </Card>
            )}
             {student.status === 'approved' && (
              <div className="inline-flex self-start items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-green)]/15 text-[var(--accent-green)] text-[13px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-green)]" />
                Active Student
              </div>
            )}
            {student.status === 'rejected' && (
              <div className="inline-flex self-start items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-red)]/15 text-[var(--accent-red)] text-[13px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-red)]" />
                Rejected
              </div>
            )}
            <Button variant="destructive" className="w-full h-9 text-[14px] mt-2" onClick={handleRemoveStudent} isLoading={isRemoving}>
              Remove Student
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[var(--bg-secondary)] p-4 rounded-[16px]">
              <div className="text-[28px] font-bold text-[var(--accent)]">{stats.average_score}%</div>
              <div className="text-[13px] text-[var(--text-secondary)]">Average Score</div>
            </div>
            <div className="bg-[var(--bg-secondary)] p-4 rounded-[16px]">
              <div className="text-[28px] font-bold">{stats.total_attempts}</div>
              <div className="text-[13px] text-[var(--text-secondary)]">Quizzes Taken</div>
            </div>
          </div>

          <div className="bg-[var(--bg-secondary)] rounded-[16px] p-6">
            <h3 className="font-semibold text-[17px] mb-4 flex items-center gap-2">
              <Sparkles size={20} className="text-[var(--accent)]" />
              AI Insights
            </h3>
            <p className="text-[15px] text-[var(--text-secondary)] mb-6">
              Generate a personalized learning path based on {student.name}'s recent quiz performance.
            </p>
            <Button 
              onClick={handleGeneratePath} 
              isLoading={isGenerating} 
              className="w-full bg-gradient-to-r from-[var(--accent)] to-purple-600 border-none text-white"
            >
              Generate Learning Path
            </Button>
          </div>
        </div>

         {/* Right Column: AI Output or Recent Activity */}
        <div className="w-full md:w-2/3">
          {isEditingDraft ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-[var(--bg-secondary)] p-6 md:p-8 rounded-[16px]">
              <h2 className="text-[22px] font-bold mb-4">Edit Learning Path Draft</h2>
              <p className="text-[14px] text-[var(--text-secondary)] mb-4">
                Review and customize the AI-generated study guide. Click "Approve & Publish" to make it visible on the student's dashboard.
              </p>
              <textarea
                value={learningPathDraft || ''}
                onChange={(e) => setLearningPathDraft(e.target.value)}
                className="w-full h-96 p-4 rounded-[12px] bg-[var(--fill-secondary)] border border-[var(--separator)] text-[15px] font-mono focus:outline-none focus:border-[var(--accent)] resize-y mb-6"
                placeholder="Draft learning path markdown..."
              />
              <div className="flex gap-3">
                <Button variant="primary" onClick={handleSaveDraft} isLoading={isSavingDraft} className="px-6">
                  Save Draft
                </Button>
                <Button onClick={handleApprovePath} isLoading={isApproving} className="bg-gradient-to-r from-[var(--accent-green)] to-emerald-600 border-none text-white px-6">
                  Approve & Publish
                </Button>
                <Button variant="secondary" onClick={() => setIsEditingDraft(false)}>
                  Cancel
                </Button>
              </div>
            </motion.div>
          ) : (learningPath || learningPathDraft) ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-[var(--bg-secondary)] p-6 md:p-8 rounded-[16px]">
              <div className="flex justify-between items-start mb-6 border-b border-[var(--separator)] pb-4">
                <div>
                  <h2 className="text-[22px] font-bold">Personalized Learning Path</h2>
                  {learningPathDraft && learningPathDraft !== learningPath && (
                    <span className="text-[13px] text-[var(--accent-orange)] font-semibold mt-1 block animate-pulse">
                      ⚠️ Has unpublished draft changes
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="primary" onClick={() => setIsEditingDraft(true)} className="h-8 text-[13px] px-3">
                    {learningPathDraft ? 'Edit Draft' : 'Create Draft'}
                  </Button>
                  <Button variant="secondary" onClick={() => { setLearningPath(null); setLearningPathDraft(null); }} className="h-8 text-[13px] px-3">View History</Button>
                </div>
              </div>

              {learningPath ? (
                <div className="prose prose-invert max-w-none text-[15px] leading-relaxed">
                  <ReactMarkdown>{learningPath}</ReactMarkdown>
                </div>
              ) : (
                <div className="p-4 bg-[var(--fill-secondary)] rounded-[12px] text-center text-[var(--text-secondary)] text-[14px]">
                  Draft is saved but not approved yet. Click <strong>Edit Draft</strong> above to review and publish it.
                </div>
              )}
            </motion.div>
          ) : (
            <div>
              <h2 className="text-[22px] font-bold mb-4">Recent Quizzes</h2>
              {attempts.length === 0 ? (
                <div className="text-[var(--text-secondary)] py-8 text-center bg-[var(--bg-secondary)] rounded-[16px]">
                  No quiz history available.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {attempts.map((a, i) => (
                    <div key={i} className="bg-[var(--bg-secondary)] p-4 rounded-[12px] flex justify-between items-center">
                      <div>
                        <div className="font-semibold text-[15px]">{a.quizzes.title}</div>
                        <div className="text-[13px] text-[var(--text-secondary)]">{a.quizzes.topics?.name}</div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-[13px] text-[var(--text-secondary)]">
                          {new Date(a.submitted_at).toLocaleDateString()}
                        </div>
                        <div className={`font-bold text-[17px] ${a.score >= 80 ? 'text-[var(--accent-green)]' : a.score >= 60 ? 'text-[var(--accent-orange)]' : 'text-[var(--accent-red)]'}`}>
                          {a.score}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
