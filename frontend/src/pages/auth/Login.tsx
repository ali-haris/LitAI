import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/ui/Toast';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Eye, EyeOff } from 'lucide-react';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setIsLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      showToast('Login Failed', error.message, 'error');
      setIsLoading(false);
      return;
    }

    if (data.user && data.session) {
      try {
        // Fetch profile via FastAPI to check role and status (triggers auto-creation if missing)
        const res = await fetch(`${import.meta.env.VITE_API_URL}/users/me`, {
          headers: { 'Authorization': `Bearer ${data.session.access_token}` }
        });
        if (res.ok) {
          const profile = await res.json();
          showToast('Welcome back!', undefined, 'success');
          
          if (profile.role === 'teacher') {
            navigate('/teacher/dashboard');
          } else if (profile.role === 'student') {
            if (profile.status === 'approved') {
              navigate('/student/dashboard');
            } else if (profile.status === 'pending') {
              navigate('/pending');
            } else if (profile.status === 'rejected') {
              navigate('/rejected');
            }
          }
        } else {
          showToast('Login Failed', 'Failed to retrieve your user profile.', 'error');
        }
      } catch (err) {
        showToast('Login Failed', 'Failed to connect to the profile service.', 'error');
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[var(--bg-primary)] relative overflow-hidden">
      {/* Animated Liquid Background Blobs */}
      <div className="liquid-bg-blobs">
        <div className="liquid-blob blob-blue top-[-100px] left-[-50px]" />
        <div className="liquid-blob blob-purple top-[30%] right-[-150px]" />
        <div className="liquid-blob blob-pink bottom-[-100px] left-[20%]" />
      </div>

      <div className="mb-8 text-center z-10">
        <h1 className="text-4xl font-extrabold tracking-tight mb-2 text-gradient-liquid">LitAI</h1>
      </div>
      
      <Card variant="glass" className="w-full max-w-[400px] p-8 z-10 border-white/20 dark:border-white/5 shadow-2xl">
        <h2 className="text-[22px] font-bold mb-1">Welcome back</h2>
        <p className="text-[var(--text-secondary)] text-[15px] mb-6">Sign in to continue</p>
        
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <Input 
            type="email" 
            placeholder="Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          
          <div className="relative">
            <Input 
              type={showPassword ? 'text' : 'password'} 
              placeholder="Password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button 
              type="button"
              className="absolute right-4 top-[12px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          
          <Button type="submit" isLoading={isLoading} className="mt-2">
            Sign In
          </Button>
          
          <div className="flex items-center gap-4 my-2">
            <div className="h-px bg-[var(--separator)] flex-1"></div>
            <span className="text-[var(--text-tertiary)] text-[13px]">or</span>
            <div className="h-px bg-[var(--separator)] flex-1"></div>
          </div>
          
          <Button 
            type="button" 
            variant="secondary" 
            onClick={() => navigate('/signup?role=teacher')}
          >
            Continue as Teacher
          </Button>
        </form>
        
        <div className="mt-6 text-center">
          <p className="text-[15px] text-[var(--text-secondary)]">
            Don't have an account?{' '}
            <Link to="/signup" className="text-[var(--accent)] font-medium hover:underline">
              Sign up
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
};
