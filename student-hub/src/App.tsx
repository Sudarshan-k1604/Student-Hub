import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Resources from './pages/Resources';
import Profile from './pages/Profile';
import Discussions from './pages/Discussion';
import QuestionDetail from './pages/QuestionDetail';
import SavedCollection from './pages/SavedCollection';
import ProtectedRoute from './components/ProtectedRoute'; // Import the new component

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <Routes>
            {/* PUBLIC ROUTES (Accessible by anyone) */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* PROTECTED ROUTES (Must be logged in to see ANY of these) */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Resources />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/discussions" element={<Discussions />} />
              <Route path="/discussion/:id" element={<QuestionDetail />} />
              <Route path="/saved" element={<SavedCollection />} />
            </Route>

          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;