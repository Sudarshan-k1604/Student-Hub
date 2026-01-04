import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import AvatarUpload from '../components/AvatarUpload'; // Import the new component

export default function Profile() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [bio, setBio] = useState('');
  const [major, setMajor] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  useEffect(() => {
    if (user) getProfile();
  }, [user]);

  const getProfile = async () => {
    const { data } = await supabase.from('profiles').select('*').eq('id', user?.id).single();
    if (data) {
      setProfile(data);
      setBio(data.bio || '');
      setMajor(data.major || '');
      setAvatarUrl(data.avatar_url || '');
    }
    setLoading(false);
  };

  const updateProfile = async (event?: React.FormEvent) => {
    if(event) event.preventDefault();
    
    const { error } = await supabase
      .from('profiles')
      .update({ bio, major, avatar_url: avatarUrl }) // Update avatar_url too
      .eq('id', user?.id);
      
    if (error) alert('Error updating profile');
    else alert('Profile updated!');
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="max-w-md mx-auto p-6 bg-white shadow mt-10 rounded">
      <h1 className="text-2xl font-bold mb-6 text-center">Your Profile</h1>
      
      {/* 1. Add Avatar Upload Component */}
      {user && (
        <AvatarUpload 
          uid={user.id}
          url={avatarUrl}
          onUpload={(url) => {
            setAvatarUrl(url);
            // Optional: Auto-save when image is picked
            supabase.from('profiles').update({ avatar_url: url }).eq('id', user.id);
          }}
        />
      )}

      <div className="mb-4 text-center">
        <h2 className="text-xl font-semibold">{profile?.full_name}</h2>
        <p className="text-gray-500">{user?.email}</p>
      </div>

      <form onSubmit={updateProfile}>
        <div className="mb-4">
          <label className="block text-gray-700 font-bold mb-2">Major</label>
          <input type="text" value={major} onChange={(e) => setMajor(e.target.value)} className="w-full p-2 border rounded"/>
        </div>

        <div className="mb-6">
          <label className="block text-gray-700 font-bold mb-2">Bio</label>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} className="w-full p-2 border rounded h-24"/>
        </div>

        <button className="w-full bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
          Save Changes
        </button>
      </form>
    </div>
  );
}