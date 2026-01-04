import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    // 1. Sign up with Supabase Auth
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // We pass data here so the Trigger we made in SQL can grab the name automatically
        data: { full_name: fullName }
      }
    });

    if (error) {
      alert(error.message);
    } else {
      alert('Registration successful! You can now log in.');
      navigate('/login');
    }
    setLoading(false);
  };

  return (
    <div className="flex justify-center items-center h-screen bg-gray-100">
      <form onSubmit={handleRegister} className="bg-white p-8 rounded shadow-md w-96">
        <h2 className="text-2xl font-bold mb-6 text-center">Create Account</h2>
        
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2">Full Name</label>
          <input 
            className="w-full p-2 border rounded focus:outline-blue-500" 
            type="text" 
            placeholder="John Doe" 
            value={fullName}
            onChange={e => setFullName(e.target.value)} 
            required 
          />
        </div>

        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2">Email</label>
          <input 
            className="w-full p-2 border rounded focus:outline-blue-500" 
            type="email" 
            placeholder="john@example.com" 
            value={email}
            onChange={e => setEmail(e.target.value)} 
            required 
          />
        </div>

        <div className="mb-6">
          <label className="block text-gray-700 text-sm font-bold mb-2">Password</label>
          <input 
            className="w-full p-2 border rounded focus:outline-blue-500" 
            type="password" 
            placeholder="********" 
            value={password}
            onChange={e => setPassword(e.target.value)} 
            required 
          />
        </div>

        <button 
          disabled={loading} 
          className="w-full bg-green-600 text-white p-2 rounded hover:bg-green-700 font-bold"
        >
          {loading ? 'Creating Account...' : 'Sign Up'}
        </button>
        
        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account? <Link to="/login" className="text-blue-600 font-semibold">Login</Link>
        </p>
      </form>
    </div>
  );
}