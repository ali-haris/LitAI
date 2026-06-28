import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Sheet } from '../../components/ui/Sheet';
import { Input } from '../../components/ui/Input';
import { BookOpen, MoreVertical, ChevronLeft } from 'lucide-react';

interface Topic {
  id: string;
  name: string;
  description: string;
  _count?: { quizzes: number };
}

export const TopicsList: React.FC = () => {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const navigate = useNavigate();
  const { showToast } = useToast();

  const fetchTopics = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/topics`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        setTopics(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    
    setIsLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const url = editingTopic 
        ? `${import.meta.env.VITE_API_URL}/topics/${editingTopic.id}`
        : `${import.meta.env.VITE_API_URL}/topics`;
      const method = editingTopic ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ name, description })
      });

      if (res.ok) {
        showToast(editingTopic ? 'Topic updated' : 'Topic created', undefined, 'success');
        setIsSheetOpen(false);
        fetchTopics();
      } else {
        throw new Error('Failed to save');
      }
    } catch (e) {
      showToast('Error', 'Failed to save topic', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTopic = async (topicId: string, topicName: string) => {
    if (!window.confirm(`Are you sure you want to delete the topic "${topicName}"? This will permanently delete all quizzes and quiz attempts associated with it.`)) {
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/topics/${topicId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      });

      if (res.ok) {
        showToast('Success', 'Topic deleted successfully', 'success');
        fetchTopics();
      } else {
        throw new Error('Failed to delete');
      }
    } catch (e) {
      showToast('Error', 'Failed to delete topic', 'error');
    }
  };

  const openCreateSheet = () => {
    setEditingTopic(null);
    setName('');
    setDescription('');
    setIsSheetOpen(true);
  };

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen">
      <button onClick={() => navigate('/teacher/dashboard')} className="flex items-center text-[var(--accent)] mb-4">
        <ChevronLeft size={20} /> <span className="text-[17px]">Back to Dashboard</span>
      </button>

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-[34px] font-bold">Topics & Quizzes</h1>
        <Button onClick={openCreateSheet} className="w-auto px-4 h-10">New Topic</Button>
      </div>

      {topics.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <BookOpen size={64} className="text-[var(--accent)] mb-4 opacity-80" />
          <h2 className="text-[22px] font-bold mb-2">No topics yet</h2>
          <p className="text-[var(--text-secondary)] mb-6">Create your first topic to start building quizzes.</p>
          <Button onClick={openCreateSheet}>Create First Topic</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {topics.map(topic => (
            <Card key={topic.id} className="flex flex-col">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-[20px] font-semibold">{topic.name}</h3>
                <button className="text-[var(--text-tertiary)] p-1">
                  <MoreVertical size={20} />
                </button>
              </div>
              <p className="text-[16px] text-[var(--text-secondary)] line-clamp-2 mb-4 flex-grow">
                {topic.description || "No description provided."}
              </p>
              <div className="flex gap-3">
                <Button 
                  variant="secondary" 
                  className="flex-grow"
                  onClick={() => navigate(`/teacher/topics/${topic.id}`)}
                >
                  View Quizzes
                </Button>
                <Button 
                  variant="destructive" 
                  className="w-auto px-4"
                  onClick={() => handleDeleteTopic(topic.id, topic.name)}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}


      <Sheet isOpen={isSheetOpen} onClose={() => !isLoading && setIsSheetOpen(false)}>
        <h2 className="text-[22px] font-bold mb-4">{editingTopic ? 'Edit Topic' : 'Create Topic'}</h2>
        <form onSubmit={handleSaveTopic} className="flex flex-col gap-4">
          <Input 
            placeholder="Topic Name" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <textarea
            placeholder="Description (optional)"
            className="w-full bg-[var(--bg-secondary)] border border-[var(--separator)] rounded-[12px] p-4 text-[17px] focus:border-[var(--accent)] focus:outline-none min-h-[100px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex gap-4 mt-4">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setIsSheetOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isLoading} className="flex-1">
              Save Topic
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
};
