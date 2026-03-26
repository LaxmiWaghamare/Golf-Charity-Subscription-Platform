import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import { doc, onSnapshot, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError } from './firebase';
import { Toaster, toast } from 'sonner';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import AdminPanel from './pages/AdminPanel';
import Navbar from './components/Navbar';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        if (!u.email) {
          console.error('User has no email');
          toast.error('Authentication error: No email associated with this account.');
          setLoading(false);
          return;
        }

        // Initialize profile if it doesn't exist
        const profileRef = doc(db, 'users', u.uid);
        getDoc(profileRef).then((docSnap) => {
          if (!docSnap.exists()) {
            return setDoc(profileRef, {
              uid: u.uid,
              email: u.email,
              displayName: u.displayName || '',
              photoURL: u.photoURL || null,
              subscriptionStatus: 'inactive',
              role: u.email === 'waghamarelaxmi8@gmail.com' ? 'admin' : 'user',
              scores: [],
              totalWinnings: 0,
              createdAt: new Date().toISOString()
            }).catch(err => handleFirestoreError(err, 'create', 'users/' + u.uid));
          }
        }).catch((error) => {
          console.error('Profile initialization error:', error);
          toast.error('Failed to initialize your profile. Please try refreshing.');
        });

        // Listen to user profile
        const unsubProfile = onSnapshot(profileRef, (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data());
          }
          setLoading(false);
        }, (error) => {
          console.error('Profile snapshot error:', error);
          handleFirestoreError(error, 'get', 'users/' + u.uid);
          toast.error('Error loading your profile data.');
          setLoading(false);
        });
        return () => unsubProfile();
      } else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-[#0a0502] text-white font-sans selection:bg-orange-500/30">
        <Navbar user={user} userProfile={userProfile} />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/dashboard"
            element={user ? <Dashboard user={user} userProfile={userProfile} /> : <Navigate to="/" />}
          />
          <Route
            path="/admin"
            element={userProfile?.role === 'admin' ? <AdminPanel /> : <Navigate to="/" />}
          />
        </Routes>
        <Toaster position="top-center" richColors />
      </div>
    </Router>
  );
}
