import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const TopicDetail: React.FC = () => {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const [topicName, setTopicName] = useState('');
  const [quizzes, setQuizzes] = useState<any[]>([]);

  useEffect(() => {
    const fetchQuizzes = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      // Fetch topic name roughly (using Supabase directly for ease)
      const { data: topic } = await supabase.from('topics').select('name').eq('id', topicId).single();
      if (topic) setTopicName(topic.name);

      const res = await fetch(`${import.meta.env.VITE_API_URL}/topics/${topicId}/quizzes`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) setQuizzes(await res.json());
    };
    fetchQuizzes();
  }, [topicId]);

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen">
      <button 
        onClick={() => navigate('/teacher/dashboard')} // usually /teacher/topics but we mapped dashboard to it temporarily
        className="flex items-center text-[var(--accent)] mb-4"
      >
        <ChevronLeft size={20} /> <span className="text-[17px]">Back</span>
      </button>

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-[34px] font-bold">{topicName || 'Topic Details'}</h1>
        <Button onClick={() => navigate(`/teacher/topics/${topicId}/quiz/new`)} className="w-auto px-4 h-10">
          New Quiz
        </Button>
      </div>

      {quizzes.length === 0 ? (
        <div className="text-center py-20 text-[var(--text-secondary)]">
          No quizzes yet. Create your first quiz for this topic.
        </div>
      ) : (
        <div className="bg-[var(--bg-secondary)] rounded-[16px] overflow-hidden">
          {quizzes.map((quiz, i) => (
            <div key={quiz.id} 
                 className={`p-4 flex justify-between items-center bg-[var(--bg-secondary)] active:bg-[var(--fill-tertiary)] cursor-pointer transition-colors
                             ${i !== quizzes.length - 1 ? 'border-b border-[var(--separator)]' : ''}`}
                 onClick={() => navigate(`/teacher/topics/${topicId}/quiz/${quiz.id}`)}
            >
              <div>
                <h3 className="text-[17px] font-semibold mb-1">{quiz.title}</h3>
                <div className="flex items-center gap-2">
                  <span className={`text-[12px] px-2 py-0.5 rounded-full ${quiz.status === 'published' ? 'bg-[var(--accent-green)]/15 text-[var(--accent-green)]' : 'bg-[var(--fill-tertiary)] text-[var(--text-secondary)]'}`}>
                    {quiz.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {quiz.num_questions} Qs • {quiz.retake_policy} retakes
                  </span>
                </div>
              </div>
              <ChevronRight size={20} className="text-[var(--text-quaternary)]" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
