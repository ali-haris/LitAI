import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import { X } from 'lucide-react';
import { motion } from 'framer-motion';

export const QuizWindow: React.FC = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeSeconds, setTimeSeconds] = useState(0);
  const [isExitSheetOpen, setIsExitSheetOpen] = useState(false);
  const [isSubmitSheetOpen, setIsSubmitSheetOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const timerRef = useRef<any>(null);
  const answersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    const fetchQuestions = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(`${import.meta.env.VITE_API_URL}/student/quizzes/${quizId}`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setQuestions(data.questions);
        setQuiz(data.quiz);
        if (data.quiz && data.quiz.time_limit_mins) {
          setTimeSeconds(data.quiz.time_limit_mins * 60);
        }
      }
    };
    fetchQuestions();
  }, [quizId]);

  const triggerAutoSubmit = async () => {
    setIsSubmitting(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const elapsed = quiz?.time_limit_mins ? (quiz.time_limit_mins * 60) : 0;

    try {
      await fetch(`${import.meta.env.VITE_API_URL}/student/quizzes/${quizId}/attempt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ answers: answersRef.current, time_seconds: elapsed })
      });
      navigate(`/student/quiz/${quizId}/result`, { replace: true });
    } catch (e) {
      console.error(e);
      navigate(`/student/quiz/${quizId}/result`, { replace: true });
    }
  };

  useEffect(() => {
    if (!quiz) return;

    timerRef.current = setInterval(() => {
      setTimeSeconds(s => {
        if (quiz.time_limit_mins) {
          if (s <= 1) {
            clearInterval(timerRef.current);
            triggerAutoSubmit();
            return 0;
          }
          return s - 1;
        } else {
          return s + 1;
        }
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [quiz]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const elapsed = quiz && quiz.time_limit_mins
      ? (quiz.time_limit_mins * 60 - timeSeconds)
      : timeSeconds;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/student/quizzes/${quizId}/attempt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ answers, time_seconds: elapsed })
      });

      if (res.ok) {
        // Wait briefly for full screen success animation effect, then redirect
        setTimeout(() => {
          navigate(`/student/quiz/${quizId}/result`, { replace: true });
        }, 1500);
      }
    } catch (e) {
      console.error(e);
      setIsSubmitting(false);
    }
  };

  if (isSubmitting) {
    return (
      <div className="fixed inset-0 z-[100] bg-[var(--accent)] flex flex-col items-center justify-center text-white">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center">
          <div className="w-24 h-24 rounded-full border-4 border-white border-t-transparent animate-spin mb-8" />
          <h2 className="text-2xl font-bold">Submitting Quiz...</h2>
        </motion.div>
      </div>
    );
  }

  if (questions.length === 0) return null;

  const currentQ = questions[currentIndex];
  const progressPercent = ((currentIndex) / questions.length) * 100;

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-primary)] flex flex-col">
      {/* Top Bar */}
      <div className="h-[44px] flex items-center justify-between px-4 border-b border-[var(--separator)] bg-[var(--bg-secondary)]">
        <button onClick={() => setIsExitSheetOpen(true)} className="text-[var(--text-secondary)] p-1">
          <X size={24} />
        </button>
        <span className="font-semibold text-[15px]">Question {currentIndex + 1} of {questions.length}</span>
        <span className={`font-mono text-[15px] w-16 text-right transition-colors duration-300 ${quiz?.time_limit_mins && timeSeconds < 60 ? 'text-[var(--accent-red)] font-bold animate-pulse' : 'text-[var(--text-secondary)]'}`}>
          {formatTime(timeSeconds)}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1 bg-[var(--fill-tertiary)]">
        <motion.div 
          className="h-full bg-[var(--accent)]"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Main Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-[var(--bg-secondary)] rounded-[16px] p-5 mb-8 shadow-sm">
            <p className="text-[17px] leading-relaxed">{currentQ.question_text}</p>
          </div>

          <div className="flex flex-col gap-3">
            {currentQ.options.map((opt: string, oIdx: number) => {
              const isSelected = answers[currentQ.id] === oIdx;
              return (
                <motion.button
                  key={oIdx}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelectOption(currentQ.id, oIdx)}
                  className={`
                    w-full flex items-center p-4 rounded-[16px] bg-[var(--bg-secondary)] border-2 text-left transition-colors
                    ${isSelected ? 'border-[var(--accent)] bg-[var(--accent)]/10' : 'border-transparent shadow-sm hover:border-[var(--separator)]'}
                  `}
                >
                  <div className={`
                    w-8 h-8 rounded-full flex items-center justify-center mr-4 font-semibold text-[15px] shrink-0
                    ${isSelected ? 'bg-[var(--accent)] text-white' : 'bg-[var(--fill-secondary)] text-[var(--text-secondary)]'}
                  `}>
                    {String.fromCharCode(65 + oIdx)}
                  </div>
                  <span className={`text-[17px] ${isSelected ? 'text-[var(--accent)] font-medium' : 'text-[var(--text-primary)]'}`}>
                    {opt}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Nav */}
      <div className="h-[80px] bg-[var(--bg-primary)]/80 backdrop-blur-md border-t border-[var(--separator)] px-4 flex items-center justify-between pb-safe">
        <div className="max-w-2xl mx-auto w-full flex justify-between gap-4">
          <Button 
            variant="secondary" 
            className="flex-1 max-w-[120px]" 
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex(i => i - 1)}
          >
            Back
          </Button>
          
          {currentIndex === questions.length - 1 ? (
            <Button className="flex-1" onClick={() => setIsSubmitSheetOpen(true)}>
              Submit Quiz
            </Button>
          ) : (
            <Button className="flex-1 max-w-[120px]" onClick={() => setCurrentIndex(i => i + 1)}>
              Next
            </Button>
          )}
        </div>
      </div>

      {/* Exit Sheet */}
      <Sheet isOpen={isExitSheetOpen} onClose={() => setIsExitSheetOpen(false)}>
        <h2 className="text-[22px] font-bold mb-2 text-center">Exit Quiz?</h2>
        <p className="text-[17px] text-[var(--text-secondary)] mb-6 text-center">Your progress will not be saved. You'll need to start over.</p>
        <div className="flex flex-col gap-3">
          <Button variant="destructive" onClick={() => navigate(-1)}>Exit</Button>
          <Button variant="secondary" onClick={() => setIsExitSheetOpen(false)}>Continue Quiz</Button>
        </div>
      </Sheet>

      {/* Submit Sheet */}
      <Sheet isOpen={isSubmitSheetOpen} onClose={() => setIsSubmitSheetOpen(false)}>
        <h2 className="text-[22px] font-bold mb-2 text-center">Submit Quiz?</h2>
        <p className="text-[17px] text-[var(--text-secondary)] mb-6 text-center">
          {Object.keys(answers).length < questions.length 
            ? `You have ${questions.length - Object.keys(answers).length} unanswered questions. Unanswered questions will be marked incorrect.` 
            : `You have answered all ${questions.length} questions.`}
        </p>
        <div className="flex flex-col gap-3">
          <Button onClick={handleSubmit}>Submit</Button>
          <Button variant="secondary" onClick={() => setIsSubmitSheetOpen(false)}>Review Answers</Button>
        </div>
      </Sheet>
    </div>
  );
};
