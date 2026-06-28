import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Users, ChevronRight, ChevronLeft } from 'lucide-react';

export const StudentsList: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStudents = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const res = await fetch(`${import.meta.env.VITE_API_URL}/teacher/students`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) setStudents(await res.json());
    };
    fetchStudents();
  }, []);

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen">
      <button onClick={() => navigate('/teacher/dashboard')} className="flex items-center text-[var(--accent)] mb-4">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Dashboard</span>
      </button>

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-[34px] font-bold">Students</h1>
      </div>

      {students.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Users size={64} className="text-[var(--accent)] mb-4 opacity-80" />
          <h2 className="text-[22px] font-bold mb-2">No students yet</h2>
          <p className="text-[var(--text-secondary)]">When students register with your institution, they will appear here.</p>
        </div>
      ) : (
        <div className="bg-[var(--bg-secondary)] rounded-[16px] overflow-hidden">
          {students.map((student, i) => (
            <div key={student.id} 
                 className={`p-4 flex justify-between items-center bg-[var(--bg-secondary)] active:bg-[var(--fill-tertiary)] cursor-pointer transition-colors
                             ${i !== students.length - 1 ? 'border-b border-[var(--separator)]' : ''}`}
                 onClick={() => navigate(`/teacher/students/${student.id}`)}
            >
              <div>
                <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
                  <h3 className="text-[17px] font-semibold">{student.name}</h3>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    student.status === 'approved' ? 'bg-[var(--accent-green)]/15 text-[var(--accent-green)]' :
                    student.status === 'rejected' ? 'bg-[var(--accent-red)]/15 text-[var(--accent-red)]' :
                    'bg-[var(--accent-orange)]/15 text-[var(--accent-orange)]'
                  }`}>
                    {student.status}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {student.status === 'approved' ? (
                    <>
                      <span className="text-[13px] text-[var(--text-secondary)]">
                        {student.total_attempts} attempts
                      </span>
                      <span className={`text-[12px] px-2 py-0.5 rounded-full font-medium ${
                        student.average_score >= 80 ? 'bg-[var(--accent-green)]/15 text-[var(--accent-green)]' : 
                        student.average_score >= 60 ? 'bg-[var(--accent-orange)]/15 text-[var(--accent-orange)]' : 
                        'bg-[var(--accent-red)]/15 text-[var(--accent-red)]'
                      }`}>
                        Avg: {student.average_score}%
                      </span>
                    </>
                  ) : (
                    <span className="text-[13px] text-[var(--text-secondary)] italic">
                      {student.status === 'pending' ? 'Pending approval' : 'Rejected'}
                    </span>
                  )}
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

