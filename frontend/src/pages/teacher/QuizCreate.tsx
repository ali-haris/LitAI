import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ChevronLeft, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';


export const QuizCreate: React.FC = () => {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [quizId, setQuizId] = useState<string | null>(null);
  
  // Step 1 State
  const [title, setTitle] = useState('');
  const [numQuestions, setNumQuestions] = useState(10);
  const [retakePolicy, setRetakePolicy] = useState('unlimited');
  const [difficulty, setDifficulty] = useState('auto');
  const [isTimed, setIsTimed] = useState(false);
  const [timeLimitMins, setTimeLimitMins] = useState(15);
  
  // Custom Generation Fields State
  const [educationLevel, setEducationLevel] = useState("Undergraduate / Bachelor's");
  const [educationLevelCustom, setEducationLevelCustom] = useState("");
  const [quizPurpose, setQuizPurpose] = useState("Revision / Exam Prep");
  const [quizPurposeCustom, setQuizPurposeCustom] = useState("");
  const [questionStyle, setQuestionStyle] = useState("Scenario-based");
  const [questionStyleCustom, setQuestionStyleCustom] = useState("");
  const [additionalInstructions, setAdditionalInstructions] = useState("");

  // Step 2 State (Generation)
  const [questions, setQuestions] = useState<any[]>([]);

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/topics/${topicId}/quizzes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          title,
          num_questions: numQuestions,
          retake_policy: retakePolicy === 'unlimited' ? 'unlimited' : 'limited',
          max_retakes: retakePolicy === 'once' ? 1 : retakePolicy === 'twice' ? 2 : null,
          time_limit_mins: isTimed ? timeLimitMins : null,
        })
      });

      if (res.ok) {
        const quiz = await res.json();
        setQuizId(quiz.id);
        setStep(2);
        generateQuestions(session.access_token);
      }
    } catch (err) {
      showToast('Error', 'Failed to save settings', 'error');
    }
  };

  const generateQuestions = async (token: string) => {
    try {
      const finalEducationLevel = educationLevel === "Describe your audience" ? educationLevelCustom : educationLevel;
      const finalQuizPurpose = quizPurpose === "Other" ? quizPurposeCustom : quizPurpose;
      const finalQuestionStyle = questionStyle === "Other" ? questionStyleCustom : questionStyle;

      const payload = {
        quiz_title: title,
        num_questions: numQuestions,
        difficulty,
        education_level: finalEducationLevel || "Undergraduate / Bachelor's",
        quiz_purpose: finalQuizPurpose || "Revision / Exam Prep",
        question_style: finalQuestionStyle || "Scenario-based",
        additional_instructions: additionalInstructions || null
      };

      const res = await fetch(`${import.meta.env.VITE_API_URL}/topics/${topicId}/quizzes/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const generated = await res.json();
        setQuestions(generated);
        setStep(3);
      } else {
        throw new Error("Failed to generate");
      }
    } catch (e) {
      showToast('Generation Failed', 'Could not generate questions. Please try again.', 'error');
      setStep(1); // back to settings
    }
  };

  const handlePublish = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !quizId) return;

    try {
      // 1. Save questions
      await fetch(`${import.meta.env.VITE_API_URL}/quizzes/${quizId}/questions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(questions)
      });

      // 2. Publish
      const res = await fetch(`${import.meta.env.VITE_API_URL}/quizzes/${quizId}/publish`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });

      if (res.ok) {
        showToast('Quiz published!', 'Students can now see it.', 'success');
        navigate(`/teacher/topics/${topicId}`);
      }
    } catch (e) {
      showToast('Publish Failed', 'Failed to publish quiz.', 'error');
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto min-h-screen pb-32">
      <div className="flex items-center gap-2 mb-8">
        <button onClick={() => navigate(-1)} className="text-[var(--accent)]"><ChevronLeft size={24} /></button>
        <div className="flex-1 flex gap-2">
          {[1, 2, 3].map(s => (
            <div key={s} className={`h-2 flex-1 rounded-full ${step >= s ? 'bg-[var(--accent)]' : 'bg-[var(--fill-tertiary)]'}`} />
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            <h1 className="text-[34px] font-bold mb-6">Quiz Settings</h1>
            <form onSubmit={handleStep1Submit} className="flex flex-col gap-6">
              <div className="flex flex-col gap-1 w-full">
                <label className="text-[17px] font-semibold text-[var(--text-secondary)] mb-1">Quiz Title</label>
                <input 
                  type="text"
                  placeholder="Enter quiz title..."
                  value={title} 
                  onChange={e => setTitle(e.target.value)} 
                  required 
                  className="h-[48px] rounded-[14px] px-[16px] text-[17px] glass-input text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none transition-all duration-200 w-full"
                />
              </div>
              
              <div>
                <label className="text-[17px] font-semibold mb-2 block">Number of Questions</label>
                <input type="range" min="5" max="30" value={numQuestions} onChange={e => setNumQuestions(Number(e.target.value))} className="w-full" />
                <div className="text-center mt-2 font-mono">{numQuestions}</div>
              </div>

              <div>
                <label className="text-[17px] font-semibold mb-2 block">Retake Policy</label>
                <div className="flex bg-[var(--fill-tertiary)] p-1 rounded-[8px]">
                  {['unlimited', 'twice', 'once'].map(policy => (
                    <button key={policy} type="button" onClick={() => setRetakePolicy(policy)}
                            className={`flex-1 py-1.5 text-[15px] font-medium rounded-[6px] capitalize transition-all ${retakePolicy === policy ? 'bg-[var(--bg-elevated)] shadow-sm' : 'text-[var(--text-secondary)]'}`}>
                      {policy === 'once' ? 'Once' : policy === 'twice' ? 'Twice' : 'Unlimited'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[17px] font-semibold mb-2 block">Quiz Timing</label>
                <div className="flex bg-[var(--fill-tertiary)] p-1 rounded-[8px] mb-3">
                  <button type="button" onClick={() => setIsTimed(false)}
                          className={`flex-1 py-1.5 text-[15px] font-medium rounded-[6px] transition-all ${!isTimed ? 'bg-[var(--bg-elevated)] shadow-sm' : 'text-[var(--text-secondary)]'}`}>
                    Untimed
                  </button>
                  <button type="button" onClick={() => setIsTimed(true)}
                          className={`flex-1 py-1.5 text-[15px] font-medium rounded-[6px] transition-all ${isTimed ? 'bg-[var(--bg-elevated)] shadow-sm' : 'text-[var(--text-secondary)]'}`}>
                    Timed
                  </button>
                </div>
                
                <AnimatePresence>
                  {isTimed && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="overflow-hidden"
                    >
                      <label className="text-[15px] font-medium text-[var(--text-secondary)] mb-1 block">Time Limit (minutes)</label>
                      <input 
                        type="number" 
                        min="1" 
                        max="180" 
                        value={timeLimitMins} 
                        onChange={e => setTimeLimitMins(Math.max(1, Number(e.target.value)))} 
                        required 
                        className="w-full h-[48px] rounded-[14px] px-[16px] text-[17px] glass-input text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none transition-all duration-200"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div>
                <label className="text-[17px] font-semibold mb-2 block">Difficulty</label>
                <div className="flex bg-[var(--fill-tertiary)] p-1 rounded-[8px]">
                  {['auto', 'easy', 'medium', 'hard'].map(diff => (
                    <button key={diff} type="button" onClick={() => setDifficulty(diff)}
                            className={`flex-1 py-1 text-[15px] font-medium rounded-[6px] capitalize transition-all ${difficulty === diff ? 'bg-[var(--bg-elevated)] shadow-sm' : 'text-[var(--text-secondary)]'}`}>
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-px bg-[var(--separator)] my-2" />

              <div>
                <label className="text-[17px] font-semibold mb-2 block">Education Level</label>
                <select 
                  value={educationLevel} 
                  onChange={e => setEducationLevel(e.target.value)}
                  className="w-full h-[48px] rounded-[12px] px-[16px] text-[15px] bg-[var(--bg-secondary)] border border-[var(--separator)] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="Middle School (Ages 11–14)">Middle School (Ages 11–14)</option>
                  <option value="High School (Ages 14–18)">High School (Ages 14–18)</option>
                  <option value="Undergraduate / Bachelor's">Undergraduate / Bachelor's</option>
                  <option value="Graduate / Master's">Graduate / Master's</option>
                  <option value="Describe your audience">Describe your audience</option>
                </select>
                
                <AnimatePresence>
                  {educationLevel === "Describe your audience" && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="overflow-hidden"
                    >
                      <input 
                        type="text"
                        placeholder="Describe your audience" 
                        value={educationLevelCustom} 
                        onChange={e => setEducationLevelCustom(e.target.value)} 
                        required 
                        className="w-full h-[48px] rounded-[14px] px-[16px] text-[17px] glass-input text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none transition-all duration-200"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div>
                <label className="text-[17px] font-semibold mb-2 block">Quiz Purpose</label>
                <select 
                  value={quizPurpose} 
                  onChange={e => setQuizPurpose(e.target.value)}
                  className="w-full h-[48px] rounded-[12px] px-[16px] text-[15px] bg-[var(--bg-secondary)] border border-[var(--separator)] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="Baseline Assessment">Baseline Assessment</option>
                  <option value="End of Unit Test">End of Unit Test</option>
                  <option value="Quick Check-in">Quick Check-in</option>
                  <option value="Revision / Exam Prep">Revision / Exam Prep</option>
                  <option value="Research Data Collection">Research Data Collection</option>
                  <option value="Other">Other</option>
                </select>
                
                <AnimatePresence>
                  {quizPurpose === "Other" && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="overflow-hidden"
                    >
                      <input 
                        type="text"
                        placeholder="Describe the purpose" 
                        value={quizPurposeCustom} 
                        onChange={e => setQuizPurposeCustom(e.target.value)} 
                        required 
                        className="w-full h-[48px] rounded-[14px] px-[16px] text-[17px] glass-input text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none transition-all duration-200"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div>
                <label className="text-[17px] font-semibold mb-2 block">Question Style</label>
                <select 
                  value={questionStyle} 
                  onChange={e => setQuestionStyle(e.target.value)}
                  className="w-full h-[48px] rounded-[12px] px-[16px] text-[15px] bg-[var(--bg-secondary)] border border-[var(--separator)] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="Scenario-based">Scenario-based</option>
                  <option value="Conceptual">Conceptual</option>
                  <option value="Applied">Applied</option>
                  <option value="Critical Thinking">Critical Thinking</option>
                  <option value="Mixed">Mixed</option>
                  <option value="Other">Other</option>
                </select>
                
                <AnimatePresence>
                  {questionStyle === "Other" && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0, marginTop: 0 }}
                      animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0 }}
                      className="overflow-hidden"
                    >
                      <input 
                        type="text"
                        placeholder="Describe the style" 
                        value={questionStyleCustom} 
                        onChange={e => setQuestionStyleCustom(e.target.value)} 
                        required 
                        className="w-full h-[48px] rounded-[14px] px-[16px] text-[17px] glass-input text-[var(--text-primary)] placeholder-[var(--text-tertiary)] focus:outline-none transition-all duration-200"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div>
                <label className="text-[17px] font-semibold mb-2 block">Additional Instructions (Optional)</label>
                <textarea 
                  placeholder="e.g. Focus on workplace scenarios. Avoid questions about coding. Students have already studied neural networks." 
                  value={additionalInstructions} 
                  onChange={e => setAdditionalInstructions(e.target.value)}
                  className="w-full min-h-[100px] rounded-[12px] p-[16px] text-[15px] bg-[var(--bg-secondary)] border border-[var(--separator)] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none resize-y font-sans"
                />
              </div>

              <Button type="submit">Continue</Button>
            </form>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-32 text-center">
            <h2 className="text-[28px] font-bold mb-2">Generating {numQuestions} Questions...</h2>
            <p className="text-[var(--text-secondary)] mb-8">Powered by Gemini AI — crafting scenario-based questions.</p>
            <div className="flex gap-2">
              <motion.div className="w-3 h-3 rounded-full bg-[var(--accent)]" animate={{ y: [0, -10, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0 }} />
              <motion.div className="w-3 h-3 rounded-full bg-[var(--accent)]" animate={{ y: [0, -10, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }} />
              <motion.div className="w-3 h-3 rounded-full bg-[var(--accent)]" animate={{ y: [0, -10, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }} />
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-[34px] font-bold mb-6">Review Questions</h1>
            <div className="flex flex-col gap-4 mb-8">
              {questions.map((q, idx) => (
                <Card key={idx} className="relative">
                  <p className="text-[17px] font-semibold mb-4 pr-8">{idx + 1}. {q.question}</p>
                  <div className="flex flex-col gap-2">
                    {q.options.map((opt: string, oIdx: number) => (
                      <div key={oIdx} className={`p-3 rounded-[12px] border ${oIdx === q.correct_answer ? 'border-[var(--accent-green)] bg-[var(--accent-green)]/10 text-[var(--accent-green)] font-medium' : 'border-[var(--separator)] text-[var(--text-secondary)]'}`}>
                        {String.fromCharCode(65 + oIdx)}. {opt}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-3 bg-[var(--fill-tertiary)] rounded-[12px] text-[15px] text-[var(--text-secondary)] italic">
                    {q.explanation}
                  </div>
                  <button className="absolute top-4 right-4 text-[var(--accent)] p-2 rounded-full hover:bg-[var(--fill-tertiary)] transition-colors">
                    <RefreshCw size={20} />
                  </button>
                </Card>
              ))}
            </div>
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-[var(--bg-elevated)]/80 backdrop-blur-md border-t border-[var(--separator)] flex gap-4">
              <Button variant="secondary" className="flex-1" onClick={() => navigate(`/teacher/topics/${topicId}`)}>Save as Draft</Button>
              <Button className="flex-1" onClick={handlePublish}>Publish Quiz</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

