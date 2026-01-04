import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { FileText, Download, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SavedCollection() {
  const { user } = useAuth();
  const [savedItems, setSavedItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchSaved();
  }, [user]);

  const fetchSaved = async () => {
    // We join 'saved_resources' with 'resources' to get the file details
    const { data, error } = await supabase
      .from('saved_resources')
      .select('*, resources(*, profiles(full_name))')
      .order('created_at', { ascending: false });
      
    if (error) console.error(error);
    if (data) setSavedItems(data);
    setLoading(false);
  };

  const removeSaved = async (id: string) => {
    await supabase.from('saved_resources').delete().eq('id', id);
    setSavedItems(prev => prev.filter(item => item.id !== id));
  };

  if (loading) return <div className="p-8">Loading collection...</div>;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">My Saved Collection</h1>

      {savedItems.length === 0 ? (
        <div className="text-center py-10 bg-white rounded shadow">
          <p className="text-gray-500 mb-4">You haven't saved any resources yet.</p>
          <Link to="/" className="text-blue-600 font-semibold">Browse Resources</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {savedItems.map((item) => (
            <div key={item.id} className="bg-white p-4 rounded shadow border flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="bg-purple-100 p-3 rounded text-purple-600">
                    <FileText size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{item.resources.title}</h3>
                  <p className="text-sm text-gray-500">
                    {item.resources.category} • Shared by {item.resources.profiles?.full_name}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <a 
                  href={item.resources.file_url} 
                  target="_blank" 
                  rel="noreferrer"
                  className="bg-gray-100 p-2 rounded hover:bg-gray-200 text-gray-700"
                  title="Download"
                >
                  <Download size={20} />
                </a>
                <button 
                  onClick={() => removeSaved(item.id)}
                  className="text-red-400 hover:text-red-600 p-2"
                  title="Remove from collection"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}