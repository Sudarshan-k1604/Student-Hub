import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, Bookmark } from 'lucide-react'; // Added Bookmark icon

export default function Navbar() {
  const { user, signOut } = useAuth();

  return (
    <nav className="bg-white shadow p-4 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="text-xl font-bold text-blue-600 flex items-center gap-2">
          StudentHub
        </Link>

        {/* Links */}
        <div className="flex items-center gap-6">
          <Link to="/" className="text-gray-600 hover:text-blue-600 font-medium">Resources</Link>
          <Link to="/discussions" className="text-gray-600 hover:text-blue-600 font-medium">Discussions</Link>

          {/* Logic: Show User Links if logged in, OR Login/Register if logged out */}
          {user ? (
            <>
              {/* NEW: Link to Saved Collection */}
              <Link to="/saved" className="flex items-center gap-2 font-medium text-gray-700 hover:text-blue-600">
                <Bookmark size={18} />
                My Collection
              </Link>

              <Link to="/profile" className="flex items-center gap-2 font-medium text-gray-700 hover:text-blue-600">
                <User size={18} />
                Profile
              </Link>
              
              <button 
                onClick={signOut} 
                className="flex items-center gap-2 text-red-500 hover:text-red-700 font-medium"
              >
                <LogOut size={18} />
                Logout
              </button>
            </>
          ) : (
            <div className="flex gap-4">
              <Link 
                to="/login" 
                className="text-gray-700 hover:text-blue-600 font-medium py-2"
              >
                Login
              </Link>
              <Link 
                to="/register" 
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 font-medium transition"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}