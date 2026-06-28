import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { MessageSquare, Sparkles, Brain, Award, CheckCircle, AlertTriangle, ChevronRight, Copy, Check, ChevronLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface PromptAttempt {
  id: string;
  prompt_text: string;
  clarity: number;
  specificity: number;
  context: number;
  safety_awareness: number;
  format_instruction: number;
  overall_score: number;
  improved_prompt: string;
  what_worked: string[];
  needs_improvement: string[];
  improvement_explanation: string;
  created_at: string;
}

export const PromptLab: React.FC = () => {
  const navigate = useNavigate();
  const [promptText, setPromptText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<PromptAttempt[]>([]);
  const [selectedAttempt, setSelectedAttempt] = useState<PromptAttempt | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const { showToast } = useToast();

  const fetchHistory = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/student/prompt-lab/history`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        setHistory(await res.json());
      }
    } catch (e) {
      console.error("Failed to load prompt lab history", e);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;

    setIsLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/student/prompt-lab/evaluate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ prompt_text: promptText })
      });

      if (res.ok) {
        const data = await res.json();
        setSelectedAttempt(data);
        showToast('Success', 'AI Prompt Evaluation Complete!', 'success');
        setPromptText('');
        fetchHistory();
      } else {
        throw new Error('Failed to evaluate');
      }
    } catch (err) {
      showToast('Evaluation Failed', 'Gemini AI was unable to evaluate your prompt. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    showToast('Copied', 'Improved prompt copied to clipboard!', 'success');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-[var(--accent-green)]';
    if (score >= 60) return 'text-[var(--accent-orange)]';
    return 'text-[var(--accent-red)]';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-[var(--accent-green)]';
    if (score >= 60) return 'bg-[var(--accent-orange)]';
    return 'bg-[var(--accent-red)]';
  };

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto flex flex-col gap-8 pb-24">
      <button onClick={() => navigate('/student/dashboard')} className="flex items-center text-[var(--accent)] mb-2 self-start">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Dashboard</span>
      </button>

      <div className="flex flex-col gap-1">
        <h1 className="text-[34px] font-bold tracking-tight">Prompt Lab 🧪</h1>
        <p className="text-[16px] text-[var(--text-secondary)]">
          Write a prompt, and Gemini AI will grade it across five dimensions and refine it.
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Sandbox Form */}
        <div className="w-full md:w-1/2 flex flex-col gap-6">
          <Card variant="glass" className="p-6">
            <h2 className="text-[20px] font-bold mb-4 flex items-center gap-2">
              <Brain size={20} className="text-[var(--accent)]" />
              Prompt Sandbox
            </h2>
            <form onSubmit={handleEvaluate} className="flex flex-col gap-4">
              <textarea
                placeholder="Type your prompt here... (e.g., 'Write a story about a robot who discovers music')"
                className="w-full bg-[var(--bg-secondary)] border border-[var(--separator)] rounded-[14px] p-4 text-[16px] focus:border-[var(--accent)] focus:outline-none min-h-[160px] resize-none glass-input text-[var(--text-primary)]"
                value={promptText}
                onChange={e => setPromptText(e.target.value)}
                required
                disabled={isLoading}
              />
              <Button type="submit" isLoading={isLoading} className="w-full">
                Evaluate Prompt
              </Button>
            </form>
          </Card>

          {/* History Panel */}
          <div>
            <h2 className="text-[20px] font-bold mb-4">Evaluation History</h2>
            {history.length === 0 ? (
              <div className="text-center py-10 bg-[var(--bg-secondary)]/30 rounded-[16px] border border-[var(--separator)] text-[var(--text-secondary)] text-[14px]">
                No previous attempts yet.
              </div>
            ) : (
              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className={`p-4 border rounded-[14px] flex justify-between items-center transition-all cursor-pointer ${
                      selectedAttempt?.id === h.id
                        ? 'border-[var(--accent)] bg-[var(--accent)]/5'
                        : 'border-[var(--separator)] bg-[var(--bg-secondary)]/50 hover:bg-[var(--fill-secondary)]'
                    }`}
                    onClick={() => setSelectedAttempt(h)}
                  >
                    <div className="truncate flex-1 pr-4">
                      <p className="font-semibold text-[14px] text-[var(--text-primary)] truncate">
                        {h.prompt_text}
                      </p>
                      <span className="text-[11px] text-[var(--text-tertiary)]">
                        {new Date(h.created_at).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-[15px] font-bold ${getScoreColor(h.overall_score)}`}>
                        {h.overall_score}/100
                      </span>
                      <ChevronRight size={16} className="text-[var(--text-quaternary)]" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Evaluation Output */}
        <div className="w-full md:w-1/2">
          {isLoading ? (
            <Card variant="glass" className="h-[400px] flex flex-col items-center justify-center text-center p-8">
              <Sparkles size={40} className="text-[var(--accent)] animate-spin mb-4" />
              <h3 className="text-[18px] font-bold mb-2">Analyzing Prompt Structure...</h3>
              <p className="text-[14px] text-[var(--text-secondary)]">Gemini AI is reviewing clarity, constraints, context, safety, and format instructions.</p>
            </Card>
          ) : selectedAttempt ? (
            <div className="flex flex-col gap-6">
              {/* Score breakdown card */}
              <Card variant="glass" className="p-6 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-[#007AFF]/5 to-[#AF52DE]/5 pointer-events-none" />
                <div className="flex justify-between items-center mb-6 relative z-10">
                  <h3 className="text-[20px] font-bold flex items-center gap-2">
                    <Award size={20} className="text-[var(--accent-purple)]" />
                    AI Critique
                  </h3>
                  <div className={`text-[28px] font-extrabold ${getScoreColor(selectedAttempt.overall_score)}`}>
                    {selectedAttempt.overall_score}%
                  </div>
                </div>

                <div className="flex flex-col gap-4 relative z-10">
                  {/* Progress bars */}
                  {[
                    { name: 'Clarity', val: selectedAttempt.clarity },
                    { name: 'Specificity', val: selectedAttempt.specificity },
                    { name: 'Context', val: selectedAttempt.context },
                    { name: 'Safety Awareness', val: selectedAttempt.safety_awareness },
                    { name: 'Format Instruction', val: selectedAttempt.format_instruction },
                  ].map((bar, idx) => (
                    <div key={idx} className="flex flex-col gap-1">
                      <div className="flex justify-between text-[13px] font-semibold text-[var(--text-secondary)]">
                        <span>{bar.name}</span>
                        <span>{bar.val}%</span>
                      </div>
                      <div className="h-2 w-full bg-[var(--fill-tertiary)] rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${getScoreBgColor(bar.val)}`}
                          style={{ width: `${bar.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Improved prompt card */}
              <Card variant="glass" className="p-6 border-white/20 dark:border-white/5 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-[#AF52DE]/5 to-[#FF375F]/5 pointer-events-none" />
                <div className="flex justify-between items-center mb-3 relative z-10">
                  <h3 className="text-[17px] font-bold text-[var(--accent-purple)] flex items-center gap-2">
                    <Sparkles size={18} />
                    AI Refined Prompt
                  </h3>
                  <button 
                    className="p-2 rounded-full hover:bg-[var(--fill-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                    onClick={() => copyToClipboard(selectedAttempt.improved_prompt)}
                  >
                    {isCopied ? <Check size={18} className="text-[var(--accent-green)]" /> : <Copy size={18} />}
                  </button>
                </div>
                <p className="text-[15px] font-medium leading-relaxed bg-[var(--bg-primary)]/40 p-4 rounded-[12px] border border-[var(--separator)] select-all select-none relative z-10">
                  {selectedAttempt.improved_prompt}
                </p>
              </Card>

              {/* Bullet points evaluation */}
              <Card variant="glass" className="p-6">
                <h3 className="font-semibold text-[17px] mb-4">Analysis breakdown</h3>
                
                <div className="flex flex-col gap-4">
                  {selectedAttempt.what_worked && selectedAttempt.what_worked.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <div className="text-[14px] font-semibold text-[var(--accent-green)] flex items-center gap-1.5">
                        <CheckCircle size={16} />
                        What Worked
                      </div>
                      <ul className="list-disc pl-5 text-[14px] text-[var(--text-secondary)] flex flex-col gap-1">
                        {selectedAttempt.what_worked.map((p, idx) => <li key={idx}>{p}</li>)}
                      </ul>
                    </div>
                  )}

                  {selectedAttempt.needs_improvement && selectedAttempt.needs_improvement.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <div className="text-[14px] font-semibold text-[var(--accent-orange)] flex items-center gap-1.5">
                        <AlertTriangle size={16} />
                        Suggestions for Growth
                      </div>
                      <ul className="list-disc pl-5 text-[14px] text-[var(--text-secondary)] flex flex-col gap-1">
                        {selectedAttempt.needs_improvement.map((p, idx) => <li key={idx}>{p}</li>)}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-col gap-2 border-t border-[var(--separator)] pt-4">
                    <div className="text-[14px] font-semibold text-[var(--text-primary)]">Tutor Explanation</div>
                    <div className="text-[14px] text-[var(--text-secondary)] leading-relaxed">
                      <ReactMarkdown>{selectedAttempt.improvement_explanation}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          ) : (
            <Card variant="glass" className="h-[400px] flex flex-col items-center justify-center text-center p-8 text-[var(--text-secondary)]">
              <MessageSquare size={48} className="mb-4 text-[var(--text-quaternary)]" />
              <h3 className="text-[18px] font-bold mb-1">No Evaluation Selected</h3>
              <p className="text-[14px]">Write a prompt on the left to evaluate or select a previous attempt from history.</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
export default PromptLab;
