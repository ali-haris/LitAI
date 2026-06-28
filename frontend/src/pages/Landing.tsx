import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { BookOpen, Users, Brain, Shield, Sparkles, MessageSquare, ArrowRight, Zap, BarChart2, Clock, ChevronLeft, ChevronRight } from 'lucide-react';

export const Landing: React.FC = () => {
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const screens = [
    { src: '/screenshots/signup_page.png', title: 'Signup Portal', description: 'Quick onboarding for teachers and student roles.', category: 'teacher' },
    { src: '/screenshots/login_page.png', title: 'Secure Login', description: 'Secure access credentials authentication.', category: 'teacher' },
    { src: '/screenshots/teacher_dashboard.png', title: 'Teacher Control Center', description: 'Overview metrics, pending student requests, and recent activity logs.', category: 'teacher' },
    { src: '/screenshots/teacher_topics_list.png', title: 'Course Topics Manager', description: 'Organize study units, subject materials, and assessments.', category: 'teacher' },
    { src: '/screenshots/teacher_quiz_create.png', title: 'AI Quiz Creator', description: 'Configure difficulty, question styling, and time limits to trigger Gemini generation.', category: 'teacher' },
    { src: '/screenshots/teacher_quiz_analytics_custom.png', title: 'Class Analytics & Graphs', description: 'Inspect cohort strengths on the subtopic radar and marks distributions.', category: 'teacher' },
    { src: '/screenshots/teacher_students_list.png', title: 'Class Roster Manager', description: 'Review student statuses, course marks, and approval actions.', category: 'teacher' },
    { src: '/screenshots/teacher_student_detail.png', title: 'Student Competency & AI Pathway', description: 'Track student attempts timeline and compile generative learning paths.', category: 'teacher' },
    { src: '/screenshots/student_dashboard.png', title: 'Student Dashboard', description: 'Jump into assigned timed evaluations or launch the prompt sandbox.', category: 'student' },
    { src: '/screenshots/student_quizzes_list.png', title: 'Evaluations Syllabus', description: 'View assigned tests, countdown durations, and retake attempts history.', category: 'student' },
    { src: '/screenshots/student_quiz_take.png', title: 'Fullscreen Quiz Window', description: 'Timed quiz viewport with clean question cards and countdown logic.', category: 'student' },
    { src: '/screenshots/student_quiz_result.png', title: 'Personal Assessment Feedback', description: 'Review correct responses, wrong answers, and clear explanations.', category: 'student' },
    { src: '/screenshots/student_prompt_lab.png', title: 'Prompt Lab Sandbox', description: 'Test prompt structure and receive real-time, 5-axis criteria evaluations.', category: 'student' },
    { src: '/screenshots/student_progress.png', title: 'Competency Progress Radar', description: 'Assess strengths and weakness metrics per subtopic across all attempts.', category: 'student' }
  ];

  const filteredScreens = screens.filter(s => activeCategory === 'all' || s.category === activeCategory);

  const handleNext = () => {
    setActiveIndex(prev => (prev + 1) % filteredScreens.length);
  };

  const handlePrev = () => {
    setActiveIndex(prev => (prev - 1 + filteredScreens.length) % filteredScreens.length);
  };

  // Autoplay effect - resets interval whenever activeIndex/activeCategory/filteredScreens change
  useEffect(() => {
    const timer = setInterval(() => {
      handleNext();
    }, 4000);
    return () => clearInterval(timer);
  }, [activeIndex, activeCategory, filteredScreens.length]);

  const getCardStyle = (idx: number) => {
    let diff = idx - activeIndex;
    const len = filteredScreens.length;
    
    if (diff > len / 2) diff -= len;
    if (diff < -len / 2) diff += len;
    
    const absDiff = Math.abs(diff);
    
    const boxShadow = absDiff === 0 
      ? '0 30px 60px -15px rgba(0, 122, 255, 0.35), 0 0 50px -5px rgba(175, 82, 222, 0.2), 0 0 0 1px rgba(255,255,255,0.15)'
      : '0 10px 30px -10px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255,255,255,0.05)';

    if (absDiff > 2) {
      return { x: diff * 400, scale: 0.5, opacity: 0, zIndex: 0, boxShadow, pointerEvents: 'none' as const };
    }
    
    const scale = absDiff === 0 ? 1 : (absDiff === 1 ? 0.8 : 0.65);
    const zIndex = 10 - absDiff;
    const opacity = absDiff === 0 ? 1 : (absDiff === 1 ? 0.65 : 0.15);
    const spacing = windowWidth < 768 ? 160 : 340;
    const translateX = diff * spacing;
    
    return {
      x: translateX,
      scale: scale,
      opacity: opacity,
      zIndex: zIndex,
      boxShadow: boxShadow,
      pointerEvents: absDiff === 0 ? ('auto' as const) : ('none' as const)
    };
  };

  const handleDragEnd = (_event: any, info: any) => {
    const swipeThreshold = 50;
    if (info.offset.x < -swipeThreshold) {
      handleNext();
    } else if (info.offset.x > swipeThreshold) {
      handlePrev();
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[var(--bg-primary)] flex flex-col">
      {/* Animated Liquid Background Blobs */}
      <div className="liquid-bg-blobs">
        <div className="liquid-blob blob-blue top-[-100px] left-[-50px]" />
        <div className="liquid-blob blob-purple top-[30%] right-[-150px]" />
        <div className="liquid-blob blob-pink bottom-[-100px] left-[20%]" />
      </div>

      {/* Glass Header */}
      <header className="h-[70px] sticky top-0 z-50 glass-panel flex items-center justify-between px-6 md:px-12">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-[10px] bg-gradient-to-tr from-[#007AFF] to-[#AF52DE] flex items-center justify-center text-white font-bold shadow-md">
            L
          </div>
          <span className="font-bold text-[22px] tracking-tight bg-gradient-to-r from-[#007AFF] to-[#AF52DE] bg-clip-text text-transparent">
            LitAI
          </span>
        </div>
        
        <Button 
          variant="secondary" 
          onClick={() => navigate('/login')} 
          className="h-10 px-5 text-[15px] font-semibold"
        >
          Sign In
        </Button>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-6xl mx-auto px-6 py-12 md:py-24 z-10 flex flex-col items-center justify-center text-center">
        {/* Top Feature Tagline */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel border-white/20 dark:border-white/10 text-[14px] font-semibold text-[var(--accent)] mb-6 shadow-sm"
        >
          <Sparkles size={16} className="text-[var(--accent-purple)] animate-pulse" />
          <span>Next-Generation AI Literacy Platform</span>
        </motion.div>

        {/* Hero Headline */}
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="text-[44px] md:text-[68px] font-bold tracking-tight leading-[1.1] mb-6 max-w-4xl"
        >
          Master AI concepts through <span className="text-gradient-liquid">adaptive & interactive</span> learning.
        </motion.h1>

        {/* Hero Subtitle */}
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-[17px] md:text-[21px] text-[var(--text-secondary)] mb-10 max-w-3xl leading-relaxed font-normal"
        >
          Empower educators to generate customized, scenario-based AI assessments and enable students to accelerate their comprehension with tailored pathways, timed test modes, and an interactive prompt-engineering sandbox.
        </motion.p>

        {/* Call to Actions */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 mb-20 w-full max-w-[450px] justify-center"
        >
          <Button 
            variant="primary" 
            onClick={() => navigate('/signup?role=teacher')} 
            className="flex-1 h-12 text-[17px]"
          >
            Join as Teacher
          </Button>
          <Button 
            variant="secondary" 
            onClick={() => navigate('/signup?role=student')} 
            className="flex-1 h-12 text-[17px]"
          >
            Join as Student
          </Button>
        </motion.div>

        {/* Section Divider / Headline */}
        <div className="mb-12">
          <h2 className="text-[28px] md:text-[36px] font-bold mb-4">A complete ecosystem for AI education.</h2>
          <p className="text-[16px] text-[var(--text-secondary)] max-w-xl mx-auto">
            Powerful tools custom-built to bridge the gap between classroom theory and real-world AI applications.
          </p>
        </div>

        {/* Feature Cards Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full mb-28">
          {/* Teacher Card */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <Card variant="glass" className="h-full flex flex-col text-left border-white/20 dark:border-white/5 shadow-xl relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-[#007AFF]/5 to-[#AF52DE]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="w-12 h-12 rounded-[14px] bg-[#007AFF]/10 dark:bg-[#0A84FF]/10 flex items-center justify-center text-[var(--accent)] mb-6">
                <Users size={24} />
              </div>
              <h3 className="text-[24px] font-bold mb-3">Teacher Control Center</h3>
              <p className="text-[16px] text-[var(--text-secondary)] mb-6 flex-grow">
                Automate quiz creation, analyze learning gaps instantly, and manage student rosters with deep administrative controls.
              </p>
              <ul className="flex flex-col gap-3.5 mb-8">
                <li className="flex items-start gap-2.5 text-[15px] text-[var(--text-secondary)]">
                  <Brain size={18} className="text-[var(--accent-purple)] mt-0.5" />
                  <span><strong>AI Assessment Generator</strong>: Instantly build quizzes with specific styles, target audiences, and custom rules.</span>
                </li>
                <li className="flex items-start gap-2.5 text-[15px] text-[var(--text-secondary)]">
                  <BarChart2 size={18} className="text-[var(--accent-indigo)] mt-0.5" />
                  <span><strong>Interactive Analytics</strong>: View overall class average radar charts and individual grade distribution.</span>
                </li>
                <li className="flex items-start gap-2.5 text-[15px] text-[var(--text-secondary)]">
                  <Shield size={18} className="text-[var(--accent-green)] mt-0.5" />
                  <span><strong>Export Scores to CSV</strong>: Export comprehensive reports including names, emails, total grades, and subtopic percentages.</span>
                </li>
              </ul>
              <Button 
                variant="primary" 
                onClick={() => navigate('/signup?role=teacher')} 
                className="w-full flex items-center justify-center gap-2 h-11"
              >
                <span>Launch Teacher Console</span>
                <ArrowRight size={18} />
              </Button>
            </Card>
          </motion.div>

          {/* Student Card */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <Card variant="glass" className="h-full flex flex-col text-left border-white/20 dark:border-white/5 shadow-xl relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-[#AF52DE]/5 to-[#FF375F]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              
              <div className="w-12 h-12 rounded-[14px] bg-[#AF52DE]/10 flex items-center justify-center text-[var(--accent-purple)] mb-6">
                <BookOpen size={24} />
              </div>
              <h3 className="text-[24px] font-bold mb-3">Student Learning Hub</h3>
              <p className="text-[16px] text-[var(--text-secondary)] mb-6 flex-grow">
                Take timed assessments, inspect personalized competency dashboards, and play in an advanced prompt engineering sandbox.
              </p>
              <ul className="flex flex-col gap-3.5 mb-8">
                <li className="flex items-start gap-2.5 text-[15px] text-[var(--text-secondary)]">
                  <Clock size={18} className="text-[var(--accent)] mt-0.5" />
                  <span><strong>Timed Assessments</strong>: Build test-taking confidence with countdown timers and secure auto-submission.</span>
                </li>
                <li className="flex items-start gap-2.5 text-[15px] text-[var(--text-secondary)]">
                  <Zap size={18} className="text-[var(--accent-orange)] mt-0.5" />
                  <span><strong>Competency Radar Charts</strong>: Visually locate strengths and knowledge gaps across different AI subtopics.</span>
                </li>
                <li className="flex items-start gap-2.5 text-[15px] text-[var(--text-secondary)]">
                  <MessageSquare size={18} className="text-[var(--accent-purple)] mt-0.5" />
                  <span><strong>Interactive Prompt Lab</strong>: Test your prompting clarity in a sandbox and get immediate, multidimensional grading.</span>
                </li>
              </ul>
              <Button 
                variant="secondary" 
                onClick={() => navigate('/signup?role=student')} 
                className="w-full flex items-center justify-center gap-2 h-11"
              >
                <span>Enter Student Hub</span>
                <ArrowRight size={18} />
              </Button>
            </Card>
          </motion.div>
        </div>

        {/* Improved Feature Showcase Carousel (Moved to the end) */}
        <motion.section 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="w-full max-w-5xl mx-auto py-16 flex flex-col items-center relative"
        >
          {/* Neon Radial Gradient Glow Backdrop */}
          <div className="absolute top-[45%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[250px] md:w-[600px] h-[150px] md:h-[300px] bg-gradient-to-r from-[#007AFF]/15 to-[#AF52DE]/15 blur-[80px] md:blur-[130px] rounded-full pointer-events-none -z-10" />

          <div className="text-center mb-10">
            <span className="text-[14px] font-semibold text-[var(--accent)] tracking-wider uppercase">Interface Tour</span>
            <h2 className="text-[32px] md:text-[44px] font-bold mt-2">Visual Showcase</h2>
            <p className="text-[16px] md:text-[18px] text-[var(--text-secondary)] max-w-xl mx-auto mt-2">
              Take an interactive walkthrough of the LitAI ecosystem features and management panels.
            </p>
          </div>

          {/* Unified Apple-Style Sliding Capsule Tab Bar */}
          <div className="inline-flex p-1 bg-white/5 backdrop-blur-md rounded-full border border-white/10 mb-12 max-w-max mx-auto shadow-inner">
            {[
              { id: 'all', name: 'All Screens' },
              { id: 'teacher', name: 'Teacher Portal' },
              { id: 'student', name: 'Student Portal' }
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setActiveIndex(0);
                }}
                className={`px-5 py-2 rounded-full text-[14px] font-semibold transition-all duration-300 select-none ${
                  activeCategory === cat.id
                    ? 'bg-gradient-to-r from-[#007AFF] to-[#5856D6] text-white shadow-md shadow-blue-500/25'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* 3D Overlapping Depth Stack Carousel Slider */}
          <div className="relative w-full h-[220px] md:h-[420px] flex items-center justify-center overflow-hidden py-4">
            <AnimatePresence initial={false}>
              {filteredScreens.map((img, idx) => {
                const cardStyle = getCardStyle(idx);
                const isActive = idx === activeIndex;
                
                return (
                  <motion.div
                    key={img.src}
                    animate={cardStyle}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    drag={isActive ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    onDragEnd={handleDragEnd}
                    className={`absolute w-[220px] md:w-[500px] aspect-[1.6] rounded-[24px] overflow-hidden border border-white/5 ${isActive ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
                    onClick={() => {
                      if (!isActive) {
                        setActiveIndex(idx);
                      }
                    }}
                  >
                    <img 
                      src={img.src} 
                      alt={img.title} 
                      className="w-full h-full object-cover select-none pointer-events-none" 
                    />
                    {/* Contrast/Fade overlay for side cards to emphasize depth */}
                    {!isActive && (
                      <div className="absolute inset-0 bg-black/25 transition-all duration-300 hover:bg-black/15" />
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Premium Captions Frame */}
          <div className="text-center mt-10 h-16 max-w-lg px-6">
            <h3 className="text-[20px] font-bold text-[var(--text-primary)]">
              {filteredScreens[activeIndex]?.title}
            </h3>
            <p className="text-[14px] text-[var(--text-secondary)] mt-2 leading-relaxed">
              {filteredScreens[activeIndex]?.description}
            </p>
          </div>

          {/* Navigation chevrons (Centered circles matching visual diary design) */}
          <div className="flex justify-center gap-4 mt-6">
            <button 
              onClick={handlePrev} 
              className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center glass-panel text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-white/20 transition-all active:scale-90"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={handleNext} 
              className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center glass-panel text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-white/20 transition-all active:scale-90"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </motion.section>
      </main>

      <footer className="py-8 text-center text-[14px] text-[var(--text-tertiary)] z-10 border-t border-[var(--separator)] glass-panel mt-16">
        <p>
          © 2026 LitAI. Built for educational acceleration.{' '}
          <a 
            href="https://www.linkedin.com/in/muhammad-haris-khan18/" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-[var(--accent)] hover:underline font-semibold"
          >
            Made by Haris Khan
          </a>
        </p>
      </footer>
    </div>
  );
};
