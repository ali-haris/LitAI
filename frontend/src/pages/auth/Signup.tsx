import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/ui/Toast';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export const Signup: React.FC = () => {
  const [searchParams] = useSearchParams();
  const role = searchParams.get('role') === 'teacher' ? 'teacher' : 'student';
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [institution, setInstitution] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [teachers, setTeachers] = useState<{id: string, name: string, institution: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    if (role === 'student') {
      const fetchTeachers = async () => {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL}/users/teachers`);
          if (res.ok) {
            const data = await res.json();
            setTeachers(data);
          }
        } catch (error) {
          console.error("Failed to fetch teachers", error);
        }
      };
      fetchTeachers();
    }
  }, [role]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      showToast('Passwords do not match', undefined, 'error');
      return;
    }
    if (role === 'student' && !selectedTeacher) {
      showToast('Please select a teacher', undefined, 'error');
      return;
    }

    setIsLoading(true);
    
    // 1. Supabase Auth Signup
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role,
          status: role === 'teacher' ? 'approved' : 'pending',
          institution: role === 'teacher' ? institution : (teachers.find(t => t.id === selectedTeacher)?.institution || ''),
          teacher_id: role === 'student' ? selectedTeacher : undefined
        }
      }
    });

    if (error) {
      showToast('Signup Failed', error.message, 'error');
      setIsLoading(false);
      return;
    }

    if (data.user) {
      // 2. Create Profile via FastAPI (only if we have a session)
      if (data.session) {
        try {
          const profilePayload = {
            name,
            role,
            status: role === 'teacher' ? 'approved' : 'pending',
            institution: role === 'teacher' ? institution : undefined,
            teacher_id: role === 'student' ? selectedTeacher : undefined
          };

          await fetch(`${import.meta.env.VITE_API_URL}/users/profile`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${data.session.access_token}`
            },
            body: JSON.stringify(profilePayload)
          });
        } catch (err) {
          console.error("Failed to sync profile via API", err);
        }
      }

      if (data.session) {
        showToast('Account created!', undefined, 'success');
        if (role === 'teacher') {
          navigate('/teacher/dashboard');
        } else {
          navigate('/pending');
        }
      } else {
        showToast('Verification email sent!', 'Please check your inbox to confirm your account.', 'success');
        navigate('/login');
      }
    } else {
      showToast('Signup Failed', 'Could not create account.', 'error');
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[var(--bg-primary)] relative overflow-hidden">
      {/* Animated Liquid Background Blobs */}
      <div className="liquid-bg-blobs">
        <div className="liquid-blob blob-blue top-[-100px] left-[-50px]" />
        <div className="liquid-blob blob-purple top-[30%] right-[-150px]" />
        <div className="liquid-blob blob-pink bottom-[-100px] left-[20%]" />
      </div>

      <Card variant="glass" className="w-full max-w-[400px] p-8 z-10 border-white/20 dark:border-white/5 shadow-2xl">
        <h2 className="text-[22px] font-bold mb-1">
          {role === 'teacher' ? 'Teacher Signup' : 'Student Signup'}
        </h2>
        <p className="text-[var(--text-secondary)] text-[15px] mb-6">Create your LitAI account</p>
        
        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          <Input 
            placeholder="Full Name" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          
          <Input 
            type="email" 
            placeholder="Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {role === 'teacher' && (
            <Input 
              placeholder="Institution / University Name" 
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              required
            />
          )}

          {role === 'student' && (
            <div className="flex flex-col gap-1 w-full">
              <select 
                className="h-[48px] rounded-[12px] px-[16px] text-[17px] bg-[var(--bg-secondary)] border border-[var(--separator)] text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                value={selectedTeacher}
                onChange={(e) => setSelectedTeacher(e.target.value)}
                required
              >
                <option value="" disabled>Select Your Teacher</option>
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name} ({t.institution})</option>
                ))}
              </select>
              {teachers.length === 0 && (
                <span className="text-[13px] text-[var(--text-secondary)] mt-1">
                  No teachers registered yet. Ask your teacher to sign up first.
                </span>
              )}
            </div>
          )}
          
          <Input 
            type="password" 
            placeholder="Password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
          
          <Input 
            type="password" 
            placeholder="Confirm Password" 
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          
          <Button type="submit" isLoading={isLoading} className="mt-4">
            Sign Up
          </Button>
        </form>
        
        <div className="mt-6 text-center">
          <p className="text-[15px] text-[var(--text-secondary)]">
            Already have an account?{' '}
            <Link to="/login" className="text-[var(--accent)] font-medium hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
};
