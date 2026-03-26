import { useState, FormEvent } from 'react';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile,
  sendPasswordResetEmail
} from '../firebase';
import { X, Mail, Lock, User, ArrowRight, Loader2, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success('Signed in with Google');
      onClose();
    } catch (error: any) {
      if (error.code !== 'auth/popup-closed-by-user') {
        console.error('Google sign-in error:', error);
        toast.error('Failed to sign in with Google');
      }
    } finally {
      setLoading(false);
    }
  };

  const [errorHelp, setErrorHelp] = useState(false);

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email address');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Password reset email sent. Please check your inbox.');
      setIsForgotPassword(false);
    } catch (error: any) {
      console.error('Password reset error:', error);
      toast.error('Failed to send password reset email. Please check the email address.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    if (isForgotPassword) {
      return handleForgotPassword(e);
    }
    setLoading(true);
    setErrorHelp(false);
    try {
      if (isSignUp) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName });
        toast.success('Account created successfully');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success('Signed in successfully');
      }
      onClose();
    } catch (error: any) {
      console.error('Email auth error:', error);
      let message = 'Authentication failed';
      if (error.code === 'auth/email-already-in-use') message = 'Email already in use';
      if (error.code === 'auth/invalid-credential') {
        message = isSignUp ? 'Invalid email or password' : 'Invalid email or password. If you are new, please click "Create One" below.';
      }
      if (error.code === 'auth/weak-password') message = 'Password is too weak';
      if (error.code === 'auth/operation-not-allowed') {
        message = 'Email sign-in is not enabled in Firebase Console.';
        setErrorHelp(true);
      }
      toast.error(message, {
        duration: 6000,
        description: error.code === 'auth/operation-not-allowed' ? 'Click "Having trouble signing in?" below for the fix.' : undefined
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-md bg-[#151619] border border-white/10 rounded-[32px] overflow-hidden relative"
      >
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full hover:bg-white/5 text-white/40 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-8 sm:p-12">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold tracking-tighter uppercase mb-2">
              {isForgotPassword ? 'Reset Password' : isSignUp ? 'Create Account' : 'Welcome Back'}
            </h2>
            <p className="text-sm text-white/40 font-medium uppercase tracking-widest">
              {isForgotPassword ? 'Enter your email to receive a reset link' : isSignUp ? 'Join the golf hero community' : 'Sign in to your dashboard'}
            </p>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {errorHelp && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-2xl bg-orange-500/10 border border-orange-500/20 mb-6"
              >
                <h4 className="text-xs font-bold text-orange-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Action Required: Enable Auth
                </h4>
                <p className="text-[10px] text-white/60 leading-relaxed mb-3">
                  Email/Password sign-in is disabled in your Firebase Console. This is a security setting you must enable once.
                </p>
                <a
                  href="https://console.firebase.google.com/project/food-delivary-71007/authentication/providers"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-orange-500 text-black text-[10px] font-bold hover:bg-orange-400 transition-all"
                >
                  Enable in Firebase Console
                  <ArrowRight className="w-3 h-3" />
                </a>
              </motion.div>
            )}

            {isSignUp && !isForgotPassword && (
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-orange-500 transition-colors" />
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/5 border border-white/10 focus:outline-none focus:border-orange-500 transition-colors placeholder:text-white/20"
                />
              </div>
            )}

            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-orange-500 transition-colors" />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/5 border border-white/10 focus:outline-none focus:border-orange-500 transition-colors placeholder:text-white/20"
              />
            </div>

            {!isForgotPassword && (
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20 group-focus-within:text-orange-500 transition-colors" />
                <input
                  type="password"
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 rounded-2xl bg-white/5 border border-white/10 focus:outline-none focus:border-orange-500 transition-colors placeholder:text-white/20"
                />
              </div>
            )}

            {!isSignUp && !isForgotPassword && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsForgotPassword(true)}
                  className="text-xs text-orange-500 font-bold hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-orange-500 text-black font-bold hover:bg-orange-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  {isForgotPassword ? 'Send Reset Link' : isSignUp ? 'Create Account' : 'Sign In'}
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            {isForgotPassword && (
              <button
                type="button"
                onClick={() => setIsForgotPassword(false)}
                className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-sm font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
              >
                Back to Sign In
              </button>
            )}
          </form>

          {!isForgotPassword && (
            <>
              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/10"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold">
                  <span className="bg-[#151619] px-4 text-white/20">Or continue with</span>
                </div>
              </div>

              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-sm font-bold hover:bg-white/10 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" />
                Google Account
              </button>
            </>
          )}

          <div className="mt-8 pt-8 border-t border-white/5">
            <button
              onClick={() => setErrorHelp(!errorHelp)}
              className="text-xs text-white/20 hover:text-white/40 transition-colors uppercase tracking-widest font-bold flex items-center gap-2 mx-auto"
            >
              Having trouble signing in?
            </button>
            
            <AnimatePresence>
              {errorHelp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 space-y-4 overflow-hidden"
                >
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                    <h4 className="text-xs font-bold text-orange-500 uppercase tracking-widest mb-2">Common Solutions</h4>
                    <ul className="text-[10px] text-white/40 space-y-2 list-disc pl-4">
                      <li>
                        <strong>Enable Providers:</strong> Ensure Email/Password and Google are enabled in the{' '}
                        <a 
                          href="https://console.firebase.google.com/project/food-delivary-71007/authentication/providers"
                          target="_blank"
                          rel="noreferrer"
                          className="text-orange-500 hover:underline"
                        >
                          Firebase Console
                        </a>.
                      </li>
                      <li>
                        <strong>Domain Allowlist:</strong> Add <code>{window.location.hostname}</code> to the "Authorized domains" list in Firebase Auth settings.
                      </li>
                      <li>
                        <strong>Third-Party Cookies:</strong> If you're in an iframe, ensure your browser allows third-party cookies or try opening the app in a new tab.
                      </li>
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {!isForgotPassword && (
            <p className="mt-8 text-center text-sm text-white/40">
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-orange-500 font-bold hover:underline"
              >
                {isSignUp ? 'Sign In' : 'Create One'}
              </button>
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}

