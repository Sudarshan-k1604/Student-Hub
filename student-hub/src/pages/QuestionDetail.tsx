import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { ArrowBigUp, ArrowBigDown, CheckCircle, User, Trash2 } from 'lucide-react';

export default function QuestionDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  
  // Data States
  const [question, setQuestion] = useState<any>(null);
  const [answers, setAnswers] = useState<any[]>([]);
  const [userVotes, setUserVotes] = useState<Record<string, string>>({}); // Tracks { answerId: 'up' | 'down' }
  
  // UI States
  const [newAnswer, setNewAnswer] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id, user]); 

  const fetchData = async () => {
    if (!id) return;
    
    // 1. Fetch Question
    const { data: qData } = await supabase
      .from('questions')
      .select('*, profiles(full_name)')
      .eq('id', id)
      .single();
    setQuestion(qData);

    // 2. Fetch Answers (Sorted by Accepted, then Upvotes)
    const { data: aData } = await supabase
      .from('answers')
      .select('*, profiles(full_name)')
      .eq('question_id', id)
      .order('is_accepted', { ascending: false })
      .order('upvotes', { ascending: false });
    
    if (aData) setAnswers(aData);

    // 3. Fetch User's Votes (to highlight arrows)
    if (user) {
      const { data: vData } = await supabase
        .from('answer_votes')
        .select('answer_id, vote_type')
        .eq('user_id', user.id);
      
      if (vData) {
        // Convert to map for easy lookup: { 'answer_uuid': 'up' }
        const voteMap: Record<string, string> = {};
        vData.forEach(v => voteMap[v.answer_id] = v.vote_type);
        setUserVotes(voteMap);
      }
    }
    
    setLoading(false);
  };

  // --- ACTIONS ---

  const postAnswer = async () => {
    if (!user || !newAnswer.trim()) return;
    
    const { error } = await supabase.from('answers').insert({
      content: newAnswer,
      question_id: id,
      user_id: user.id
    });

    if (error) alert(error.message);
    else {
      setNewAnswer('');
      fetchData(); // Refresh list
    }
  };

  const handleVote = async (answerId: string, type: 'up' | 'down') => {
    if (!user) return alert("Please login to vote");

    // Call the SQL function 'handle_vote' (Handles toggle logic)
    const { error } = await supabase.rpc('handle_vote', { 
      answer_id_input: answerId, 
      vote_type_input: type 
    });

    if (error) {
      console.error(error);
      alert(error.message);
    } else {
      fetchData(); // Refresh counts and colors
    }
  };

  const markAccepted = async (answerId: string) => {
    if (user?.id !== question.user_id) return;

    // Call the SQL function 'mark_answer_accepted' (Handles toggle logic)
    const { error } = await supabase.rpc('mark_answer_accepted', {
      question_id_input: id,
      answer_id_input: answerId
    });

    if (error) {
      console.error(error);
      alert(error.message);
    } else {
      fetchData(); // Refresh UI
    }
  };

  const handleDeleteAnswer = async (answerId: string) => {
    if (!confirm("Are you sure you want to delete this answer?")) return;

    const { error } = await supabase.from('answers').delete().eq('id', answerId);
    
    if (error) alert(error.message);
    else {
        setAnswers(prev => prev.filter(a => a.id !== answerId));
    }
  };

  // --- RENDER ---

  if (loading) return <div className="p-8 text-center text-gray-500">Loading discussion...</div>;
  if (!question) return <div className="p-8 text-center text-red-500">Question not found.</div>;

  return (
    <div className="max-w-4xl mx-auto p-6">
      
      {/* --- QUESTION HEADER --- */}
      <div className="bg-white p-6 rounded shadow mb-8 border-l-4 border-blue-600">
        <h1 className="text-3xl font-bold mb-3">{question.title}</h1>
        
        <div className="flex gap-2 mb-4">
          {question.tags?.map((tag: string) => (
            <span key={tag} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-semibold">
              {tag}
            </span>
          ))}
        </div>
        
        <p className="text-gray-500 text-sm flex items-center gap-2">
          <User size={16} /> Asked by {question.profiles?.full_name || 'Anonymous'}
        </p>
      </div>

      {/* --- ANSWERS LIST --- */}
      <h3 className="text-xl font-bold mb-4">{answers.length} Answers</h3>
      
      <div className="space-y-6">
        {answers.map((ans) => {
          const myVote = userVotes[ans.id]; // 'up', 'down', or undefined

          return (
            <div key={ans.id} className={`flex gap-4 p-4 rounded shadow border ${ans.is_accepted ? 'bg-green-50 border-green-400' : 'bg-white'}`}>
              
              {/* VOTE CONTROLS (Left Side) */}
              <div className="flex flex-col items-center gap-1 min-w-[50px]">
                <button 
                  onClick={() => handleVote(ans.id, 'up')}
                  className={`p-1 rounded transition ${myVote === 'up' ? 'text-orange-600 bg-orange-100' : 'text-gray-400 hover:text-orange-500 hover:bg-gray-100'}`}
                  title="Upvote"
                >
                  <ArrowBigUp size={30} fill={myVote === 'up' ? "currentColor" : "none"} />
                </button>
                
                <span className={`font-bold text-lg ${myVote === 'up' ? 'text-orange-600' : myVote === 'down' ? 'text-purple-600' : 'text-gray-700'}`}>
                  {(ans.upvotes || 0) - (ans.downvotes || 0)}
                </span>

                <button 
                  onClick={() => handleVote(ans.id, 'down')}
                  className={`p-1 rounded transition ${myVote === 'down' ? 'text-purple-600 bg-purple-100' : 'text-gray-400 hover:text-purple-500 hover:bg-gray-100'}`}
                  title="Downvote"
                >
                  <ArrowBigDown size={30} fill={myVote === 'down' ? "currentColor" : "none"} />
                </button>

                {ans.is_accepted && <CheckCircle className="text-green-600 mt-2" size={24} />}
              </div>

              {/* ANSWER CONTENT (Right Side) */}
              <div className="flex-1 min-w-0">
                <p className="whitespace-pre-wrap mb-4 text-gray-800">{ans.content}</p>
                
                <div className="flex flex-wrap justify-between items-center text-sm border-t pt-2 mt-2 gap-2">
                  <span className="text-gray-500">Answered by <b>{ans.profiles?.full_name}</b></span>

                  <div className="flex gap-4 items-center">
                      {/* MARK AS SOLUTION (Toggle Button for Author) */}
                      {user?.id === question.user_id ? (
                        <button 
                          onClick={() => markAccepted(ans.id)}
                          className={`flex items-center gap-1 font-medium transition ${
                            ans.is_accepted 
                              ? 'text-green-600 hover:text-green-800' 
                              : 'text-gray-400 hover:text-green-600'
                          }`}
                          title={ans.is_accepted ? "Click to un-accept" : "Click to accept"}
                        >
                          <CheckCircle size={16} fill={ans.is_accepted ? "currentColor" : "none"} />
                          {ans.is_accepted ? "Accepted Solution" : "Mark as Solution"}
                        </button>
                      ) : (
                        // Label for Visitors
                        ans.is_accepted && (
                          <span className="text-green-600 font-medium text-sm flex items-center gap-1">
                            <CheckCircle size={16} fill="currentColor" /> Accepted Solution
                          </span>
                        )
                      )}

                      {/* DELETE BUTTON (Owner Only) */}
                      {user?.id === ans.user_id && (
                          <button 
                              onClick={() => handleDeleteAnswer(ans.id)}
                              className="text-red-400 hover:text-red-600 flex items-center gap-1 ml-4"
                              title="Delete Answer"
                          >
                              <Trash2 size={16} /> Delete
                          </button>
                      )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* --- POST ANSWER FORM --- */}
      {user ? (
        <div className="mt-10 bg-gray-50 p-6 rounded border">
          <h4 className="font-bold mb-2 text-lg">Your Answer</h4>
          <textarea 
            className="w-full p-3 border rounded mb-3 h-32 focus:outline-blue-500 focus:ring-1 focus:ring-blue-500" 
            placeholder="Type your solution here..."
            value={newAnswer} 
            onChange={e => setNewAnswer(e.target.value)} 
          />
          <button 
            onClick={postAnswer} 
            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 font-medium"
          >
            Post Answer
          </button>
        </div>
      ) : (
        <div className="mt-8 text-center p-4 bg-yellow-50 border border-yellow-200 rounded text-yellow-800">
          Please <Link to="/login" className="underline font-bold">login</Link> to answer this question.
        </div>
      )}
    </div>
  );
}