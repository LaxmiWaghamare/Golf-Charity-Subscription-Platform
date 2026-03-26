import { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { LogOut, LayoutDashboard, Settings, Trophy } from 'lucide-react';
import { cn } from '../lib/utils';
import AuthModal from './AuthModal';

interface NavbarProps {
  user: User | null;
  userProfile: any;
}

export default function Navbar({ user, userProfile }: NavbarProps) {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const handleLogout = () => signOut(auth);

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0502]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2 group">
                <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center group-hover:rotate-12 transition-transform">
                  <Trophy className="w-6 h-6 text-black" />
                </div>
                <span className="text-xl font-bold tracking-tighter uppercase">Golf Hero</span>
              </Link>

              <div className="hidden md:flex items-center gap-6">
                <Link to="/#charities" className="text-sm font-medium text-white/60 hover:text-white transition-colors">Charities</Link>
                <Link to="/#how-it-works" className="text-sm font-medium text-white/60 hover:text-white transition-colors">How it Works</Link>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {user ? (
                <>
                  {userProfile?.role === 'admin' && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 text-sm font-medium transition-colors"
                    >
                      <Settings className="w-4 h-4" />
                      Admin
                    </Link>
                  )}
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2 px-4 py-2 rounded-full bg-orange-500 text-black text-sm font-bold hover:bg-orange-400 transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-6 py-2 rounded-full bg-white text-black text-sm font-bold hover:bg-white/90 transition-colors"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
      />
    </>
  );
}
