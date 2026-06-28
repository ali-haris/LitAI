import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useToast } from '../../components/ui/Toast';
import { ChevronLeft, Clock, Calendar, Download } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

export const QuizDetail: React.FC = () => {
  const { topicId, quizId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [quiz, setQuiz] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<'questions' | 'results' | 'analytics'>('questions');
  const [analytics, setAnalytics] = useState<{ radar_data: any[]; bar_data: any[]; student_breakdown: any[] } | null>(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);

  useEffect(() => {
    const fetchQuizAndAttempts = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // 1. Fetch quiz info
      const { data: quizData } = await supabase.from('quizzes').select('*').eq('id', quizId).single();
      if (quizData) setQuiz(quizData);

      // 2. Fetch questions
      const { data: questionsData } = await supabase.from('questions').select('*').eq('quiz_id', quizId).order('order_index');
      if (questionsData) setQuestions(questionsData);

      // 3. Fetch attempts (filtering out attempts from deleted students)
      const { data: attemptsData } = await supabase.from('quiz_attempts').select('*, profiles(name)').eq('quiz_id', quizId).order('submitted_at', { ascending: false });
      if (attemptsData) {
        setAttempts(attemptsData.filter((att: any) => att.profiles !== null));
      }
    };

    fetchQuizAndAttempts();
  }, [quizId]);

  useEffect(() => {
    if (activeTab !== 'analytics' || analytics) return;

    const fetchAnalytics = async () => {
      setIsLoadingAnalytics(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/quizzes/${quizId}/analytics`, {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setAnalytics(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoadingAnalytics(false);
      }
    };

    fetchAnalytics();
  }, [activeTab, quizId]);

  const handleExportCSV = () => {
    if (!analytics || !analytics.student_breakdown || analytics.student_breakdown.length === 0) {
      showToast('No Data', 'No student scores available to export.', 'error');
      return;
    }

    // 1. Gather all subtopics dynamically
    const firstStudent = analytics.student_breakdown[0];
    const subtopics = Object.keys(firstStudent.subtopic_scores || {});

    // 2. Build headers
    const headers = ['Student Name', 'Student Email', 'Total Score', ...subtopics.map(s => `${s} Score (%)`)];

    // 3. Build rows
    const rows = analytics.student_breakdown.map(student => {
      const subtopicValues = subtopics.map(subt => `${student.subtopic_scores[subt] ?? 0}%`);
      return [
        `"${student.student_name.replace(/"/g, '""')}"`,
        `"${student.student_email.replace(/"/g, '""')}"`,
        `"${student.total_score}%"`,
        ...subtopicValues.map(val => `"${val}"`)
      ];
    });

    // 4. Combine headers and rows
    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    // 5. Create a download link and trigger click
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${quiz?.title || 'quiz'}_student_scores.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteQuiz = async () => {
    if (!window.confirm("Are you sure you want to delete this quiz? This action cannot be undone.")) return;
    setIsDeleting(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/quizzes/${quizId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        showToast('Quiz Deleted', 'The quiz has been successfully deleted.', 'success');
        navigate(`/teacher/topics/${topicId}`);
      } else {
        throw new Error('Failed to delete');
      }
    } catch (e) {
      showToast('Delete Failed', 'Failed to delete quiz.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/quizzes/${quizId}/publish`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        showToast('Quiz Published', 'Students can now see and take this quiz.', 'success');
        setQuiz((prev: any) => ({ ...prev, status: 'published' }));
      } else {
        throw new Error('Failed to publish');
      }
    } catch (e) {
      showToast('Publish Failed', 'Failed to publish quiz.', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  if (!quiz) {
    return (
      <div className="p-8 text-center text-[var(--text-secondary)]">
        Loading quiz details...
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen pb-32">
      <button onClick={() => navigate(`/teacher/topics/${topicId}`)} className="flex items-center text-[var(--accent)] mb-8">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Topic</span>
      </button>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className={`text-[12px] px-2.5 py-0.5 rounded-full font-semibold ${quiz.status === 'published' ? 'bg-[var(--accent-green)]/15 text-[var(--accent-green)]' : 'bg-orange-500/15 text-orange-500'}`}>
              {quiz.status === 'published' ? 'Published' : 'Draft'}
            </span>
            <span className="text-[14px] text-[var(--text-secondary)]">
              {quiz.num_questions} questions • {quiz.retake_policy} retakes
            </span>
          </div>
          <h1 className="text-[34px] font-bold leading-tight">{quiz.title}</h1>
        </div>

        <div className="flex gap-3">
          {quiz.status === 'draft' && (
            <Button onClick={handlePublish} isLoading={isPublishing} className="w-auto px-6">
              Publish Quiz
            </Button>
          )}
          <Button variant="destructive" onClick={handleDeleteQuiz} isLoading={isDeleting} className="w-auto px-6">
            Delete Quiz
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--separator)] mb-6">
        <button 
          onClick={() => setActiveTab('questions')} 
          className={`py-3 px-6 text-[15px] font-semibold transition-colors border-b-2 ${activeTab === 'questions' ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
        >
          Questions ({questions.length})
        </button>
        <button 
          onClick={() => setActiveTab('results')} 
          className={`py-3 px-6 text-[15px] font-semibold transition-colors border-b-2 ${activeTab === 'results' ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
        >
          Results & Attempts ({attempts.length})
        </button>
        <button 
          onClick={() => setActiveTab('analytics')} 
          className={`py-3 px-6 text-[15px] font-semibold transition-colors border-b-2 ${activeTab === 'analytics' ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
        >
          Analytics & Graphs
        </button>
      </div>

      {activeTab === 'questions' ? (
        <div className="flex flex-col gap-4">
          {questions.map((q, idx) => (
            <Card key={q.id} variant="glass" className="p-6">
              <h3 className="font-semibold text-[17px] mb-4">
                {idx + 1}. {q.question_text}
              </h3>
              <div className="flex flex-col gap-2">
                {q.options.map((opt: string, oIdx: number) => {
                  const isCorrect = oIdx === q.correct_answer;
                  return (
                    <div 
                      key={oIdx} 
                      className={`p-3 rounded-[12px] border text-[15px] ${isCorrect ? 'bg-[var(--accent-green)]/15 border-[var(--accent-green)] text-[var(--accent-green)] font-medium' : 'border-[var(--separator)] text-[var(--text-secondary)] bg-[var(--fill-secondary)]/50'}`}
                    >
                      {String.fromCharCode(65 + oIdx)}. {opt} {isCorrect && '✓'}
                    </div>
                  );
                })}
              </div>
              {q.explanation && (
                <div className="mt-4 p-4 bg-[var(--fill-tertiary)] rounded-[12px]">
                  <span className="font-semibold text-[12px] text-[var(--text-secondary)] uppercase tracking-wider mb-1 block">Explanation</span>
                  <p className="text-[14px] text-[var(--text-primary)]">{q.explanation}</p>
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : activeTab === 'results' ? (
        <div>
          {attempts.length === 0 ? (
            <div className="bg-[var(--bg-secondary)]/50 border border-[var(--separator)] rounded-[16px] p-8 text-center text-[var(--text-secondary)]">
              No students have taken this quiz yet.
            </div>
          ) : (
            <div className="bg-[var(--bg-secondary)] rounded-[16px] overflow-hidden border border-[var(--separator)]">
              {attempts.map((att, i) => (
                <div 
                  key={att.id} 
                  className={`p-4 flex justify-between items-center transition-colors active:bg-[var(--fill-tertiary)] cursor-pointer
                              ${i !== attempts.length - 1 ? 'border-b border-[var(--separator)]' : ''}`}
                  onClick={() => navigate(`/teacher/students/${att.student_id}`)}
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold text-[15px]">{att.profiles?.name || 'Unknown Student'}</span>
                    <div className="flex items-center gap-3 text-[13px] text-[var(--text-secondary)]">
                      <span className="flex items-center gap-1"><Clock size={14} /> {Math.floor(att.time_seconds / 60)}m {att.time_seconds % 60}s</span>
                      <span className="flex items-center gap-1"><Calendar size={14} /> {new Date(att.submitted_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className={`text-[19px] font-bold ${att.score >= 80 ? 'text-[var(--accent-green)]' : att.score >= 60 ? 'text-[var(--accent-orange)]' : 'text-[var(--accent-red)]'}`}>
                    {att.score}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Analytics Tab */
        <div>
          {isLoadingAnalytics ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-12 h-12 rounded-full border-4 border-[var(--accent)] border-t-transparent animate-spin mb-4" />
              <p className="text-[var(--text-secondary)]">Loading analytics...</p>
            </div>
          ) : !analytics || analytics.radar_data.length === 0 ? (
            <div className="bg-[var(--bg-secondary)]/50 border border-[var(--separator)] rounded-[16px] p-8 text-center text-[var(--text-secondary)]">
              No analytics data available. Wait for students to submit attempts.
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="flex justify-end">
                <Button onClick={handleExportCSV} className="w-auto flex items-center gap-2 px-4 h-10">
                  <Download size={18} />
                  <span>Export Student Scores (CSV)</span>
                </Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Radar Chart Card */}
              <Card variant="glass" className="p-6">
                <h3 className="font-bold text-[17px] mb-6 text-center">Class Average by Subtopic</h3>
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="60%" data={analytics.radar_data} margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                      <PolarGrid stroke="var(--separator)" />
                      <PolarAngleAxis dataKey="subtopic" tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 500 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                      <Radar
                        name="Class Avg"
                        dataKey="score"
                        stroke="var(--accent)"
                        fill="var(--accent)"
                        fillOpacity={0.25}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Bar Chart Card */}
              <Card variant="glass" className="p-6">
                <h3 className="font-bold text-[17px] mb-6 text-center">Student Performance Distribution</h3>
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.bar_data} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" vertical={false} />
                      <XAxis dataKey="student_name" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: 'var(--separator)',
                          borderRadius: '12px',
                          color: 'var(--text-primary)'
                        }}
                      />
                      <Bar dataKey="score" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
};
export default QuizDetail;
