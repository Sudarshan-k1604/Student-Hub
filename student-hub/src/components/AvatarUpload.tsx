import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { User } from 'lucide-react';

interface Props {
  url: string | null;
  onUpload: (url: string) => void;
  uid: string;
}

export default function AvatarUpload({ url, onUpload, uid }: Props) {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (url) downloadImage(url);
  }, [url]);

  const downloadImage = async (path: string) => {
    try {
      const { data, error } = await supabase.storage.from('study-materials').download(path);
      if (error) throw error;
      const url = URL.createObjectURL(data);
      setAvatarUrl(url);
    } catch (error) {
      console.log('Error downloading image: ', error);
    }
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      if (!event.target.files || event.target.files.length === 0) return;

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const filePath = `${uid}/avatar.${fileExt}`; // Overwrites old avatar

      const { error: uploadError } = await supabase.storage
        .from('study-materials')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;
      onUpload(filePath);
    } catch (error) {
      alert('Error uploading avatar!');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center mb-6">
      {avatarUrl ? (
        <img src={avatarUrl} alt="Avatar" className="w-24 h-24 rounded-full object-cover mb-2 border" />
      ) : (
        <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center mb-2">
          <User size={40} className="text-gray-400" />
        </div>
      )}
      <div className="relative">
        <label className="bg-gray-100 px-3 py-1 rounded text-sm cursor-pointer hover:bg-gray-200 border">
          {uploading ? 'Uploading...' : 'Change Photo'}
          <input type="file" className="hidden" accept="image/*" onChange={uploadAvatar} disabled={uploading} />
        </label>
      </div>
    </div>
  );
}