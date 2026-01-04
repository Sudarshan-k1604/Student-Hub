import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Trash2 } from 'lucide-react';

export default function Discussions() {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<any[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newTags, setNewTags] = useState('');

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    const { data } = await supabase
      .from('questions')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false });
    if (data) setQuestions(data);
  };

  const createQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return alert('Must be logged in');

    const tagsArray = newTags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);

    const { error } = await supabase.from('questions').insert({
      title: newTitle,
      tags: tagsArray,
      user_id: user.id
    });

    if (error) alert(error.message);
    else {
      setNewTitle('');
      setNewTags('');
      fetchQuestions();
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm("Delete this question? This will remove all answers too.")) return;
    
    const { error } = await supabase.from('questions').delete().eq('id', id);
    if (error) alert(error.message);
    else {
        setQuestions(prev => prev.filter(q => q.id !== id));
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Discussion Board</h1>

      {user && (
        <form onSubmit={createQuestion} className="bg-white p-6 rounded shadow mb-8">
          <h3 className="font-bold text-lg mb-4">Ask a Question</h3>
          <input 
            className="w-full p-2 border rounded mb-3" 
            placeholder="What's your question?" 
            value={newTitle} 
            onChange={e => setNewTitle(e.target.value)} 
            required
          />
          <input 
            className="w-full p-2 border rounded mb-4" 
            placeholder="Tags (e.g. math, calculus, limits)" 
            value={newTags} 
            onChange={e => setNewTags(e.target.value)} 
          />
          <button className="bg-purple-600 text-white px-6 py-2 rounded hover:bg-purple-700 font-medium">Post Question</button>
        </form>
      )}

      <div className="space-y-4">
        {questions.map((q) => (
          <div key={q.id} className="bg-white p-5 rounded shadow hover:shadow-md transition relative group">
             {/* DELETE BUTTON */}
             {user?.id === q.user_id && (
                <button 
                    onClick={(e) => {
                        e.preventDefault();
                        handleDeleteQuestion(q.id);
                    }}
                    className="absolute top-4 right-4 text-gray-300 hover:text-red-500 transition"
                    title="Delete Question"
                >
                    <Trash2 size={20} />
                </button>
            )}
            
            <Link to={`/discussion/${q.id}`} className="block pr-10">
              <h3 className="text-xl font-semibold text-blue-600 hover:underline cursor-pointer">{q.title}</h3>
            </Link>
            
            <div className="flex justify-between mt-3 text-sm text-gray-500 items-center">
              <span>By {q.profiles?.full_name || 'Anonymous'}</span>
              <div className="flex gap-2">
                {q.tags && q.tags.map((tag: string) => (
                  <span key={tag} className="bg-gray-100 px-2 py-1 rounded text-xs text-gray-600 font-medium">{tag}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}