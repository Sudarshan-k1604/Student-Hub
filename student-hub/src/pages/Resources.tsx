import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { FileText, Download, Bookmark, Search, Check, Plus, X, Trash2 } from 'lucide-react';

export default function Resources() {
  const { user } = useAuth();
  
  // Data States
  const [resources, setResources] = useState<any[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  
  // UI States
  const [loading, setLoading] = useState(true);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Search/Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');

  // Upload Form States
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('General'); 
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    fetchResources();
    if (user) fetchSavedResources();
  }, [user]);

  const fetchResources = async () => {
    const { data } = await supabase
      .from('resources')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false });
    if (data) setResources(data);
    setLoading(false);
  };

  const fetchSavedResources = async () => {
    const { data } = await supabase.from('saved_resources').select('resource_id');
    if (data) {
      setSavedIds(new Set(data.map(item => item.resource_id)));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !user) return alert("Please select a file.");
    if (!newTitle.trim()) return alert("Please enter a title.");

    setUploading(true);

    try {
      const fileExt = selectedFile.name.split('.').pop();
      const filePath = `${user.id}/${Math.random()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('study-materials')
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('study-materials')
        .getPublicUrl(filePath);

      const { error: dbError } = await supabase.from('resources').insert({
        title: newTitle,
        description: newDesc,
        category: newCategory, 
        file_url: publicUrl,
        user_id: user.id
      });

      if (dbError) throw dbError;

      setShowUploadForm(false);
      setNewTitle('');
      setNewDesc('');
      setNewCategory('General');
      setSelectedFile(null);
      fetchResources();
      alert('Resource uploaded successfully!');

    } catch (error: any) {
      alert('Error uploading: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  // --- DELETE LOGIC ---
  const handleDelete = async (id: string, filePath: string) => {
    if (!confirm("Are you sure you want to delete this resource?")) return;

    // 1. Try to delete file from storage (Extract relative path)
    const relativePath = filePath.split('/study-materials/')[1]; 
    if (relativePath) {
        await supabase.storage.from('study-materials').remove([relativePath]);
    }

    // 2. Delete from DB
    const { error } = await supabase.from('resources').delete().eq('id', id);
    
    if (error) alert("Error deleting: " + error.message);
    else {
        setResources(prev => prev.filter(r => r.id !== id));
    }
  };

  const toggleSave = async (resourceId: string) => {
    if (!user) return alert("Please login to save resources.");

    if (savedIds.has(resourceId)) {
      await supabase.from('saved_resources').delete().match({ user_id: user.id, resource_id: resourceId });
      setSavedIds(prev => { const s = new Set(prev); s.delete(resourceId); return s; });
    } else {
      await supabase.from('saved_resources').insert({ user_id: user.id, resource_id: resourceId });
      setSavedIds(prev => new Set(prev).add(resourceId));
    }
  };

  const filteredResources = resources.filter(res => {
    const matchesSearch = res.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'All' || res.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-6xl mx-auto p-6 relative">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <h1 className="text-3xl font-bold text-gray-800">Study Resources</h1>
        <div className="flex gap-3 w-full md:w-auto">
            <div className="relative flex-grow md:w-64">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input 
                    type="text" 
                    placeholder="Search resources..." 
                    className="pl-10 p-2 border rounded w-full focus:ring-2 focus:ring-blue-500 outline-none"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>
            <select 
                className="p-2 border rounded bg-white" 
                value={filterCategory} 
                onChange={e => setFilterCategory(e.target.value)}
            >
                <option value="All">All Subjects</option>
                <option value="Math">Math</option>
                <option value="CS">Computer Science</option>
                <option value="Science">Science</option>
                <option value="Engineering">Engineering</option>
                <option value="General">General</option>
            </select>
            {user && (
              <button onClick={() => setShowUploadForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 flex items-center gap-2">
                <Plus size={18} /> Upload
              </button>
            )}
        </div>
      </div>

      {showUploadForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md relative">
            <button onClick={() => setShowUploadForm(false)} className="absolute top-4 right-4 text-gray-500 hover:text-black">
              <X size={24} />
            </button>
            <h2 className="text-xl font-bold mb-4">Share a Resource</h2>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Title</label>
                <input type="text" className="w-full p-2 border rounded focus:ring-blue-500" placeholder="e.g., Calculus Notes Ch.1" value={newTitle} onChange={e => setNewTitle(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea className="w-full p-2 border rounded focus:ring-blue-500" placeholder="Short description..." value={newDesc} onChange={e => setNewDesc(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Category</label>
                <select className="w-full p-2 border rounded bg-white" value={newCategory} onChange={e => setNewCategory(e.target.value)}>
                  <option value="Math">Math</option>
                  <option value="CS">Computer Science</option>
                  <option value="Science">Science</option>
                  <option value="Engineering">Engineering</option>
                  <option value="General">General</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">File</label>
                <input type="file" className="w-full p-2 border rounded bg-gray-50" onChange={e => setSelectedFile(e.target.files ? e.target.files[0] : null)} required />
              </div>
              <button type="submit" disabled={uploading} className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 disabled:bg-gray-400">
                {uploading ? 'Uploading...' : 'Submit Resource'}
              </button>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-center text-gray-500">Loading resources...</p>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResources.map((res) => (
            <div key={res.id} className="bg-white p-5 rounded-lg shadow border hover:shadow-md transition flex flex-col justify-between">
              
              <div className="flex items-start gap-4">
                <div className="bg-blue-50 p-3 rounded-lg text-blue-600 flex-shrink-0">
                    <FileText size={28} />
                </div>
                {/* FIX: min-w-0 prevents text from pushing card wider */}
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-gray-800 truncate" title={res.title}>
                    {res.title}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2 h-10 break-words">
                    {res.description || 'No description provided.'}
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600 font-medium whitespace-nowrap">
                      {res.category}
                    </span>
                    <span className="text-xs text-gray-400 truncate">
                       • {res.profiles?.full_name}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center mt-5 border-t pt-4">
                <div className="flex gap-3">
                    <button 
                    onClick={() => toggleSave(res.id)}
                    className={`flex items-center gap-1.5 text-sm font-medium transition ${
                        savedIds.has(res.id) ? 'text-blue-600' : 'text-gray-500 hover:text-blue-600'
                    }`}
                    >
                    {savedIds.has(res.id) ? <><Check size={18} /> Saved</> : <><Bookmark size={18} /> Save</>}
                    </button>

                    {/* DELETE BUTTON: Only shows for owner */}
                    {user?.id === res.user_id && (
                        <button 
                            onClick={() => handleDelete(res.id, res.file_url)}
                            className="flex items-center gap-1 text-sm font-medium text-red-400 hover:text-red-600 transition"
                            title="Delete Resource"
                        >
                            <Trash2 size={18} />
                        </button>
                    )}
                </div>

                <a 
                  href={res.file_url} 
                  target="_blank" 
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-green-600 transition"
                >
                  Download <Download size={18} />
                </a>
              </div>
            </div>
          ))}
          {filteredResources.length === 0 && !loading && (
            <div className="col-span-full text-center py-12 bg-gray-50 rounded border border-dashed border-gray-300">
              <p className="text-gray-500">No resources found matching your search.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}