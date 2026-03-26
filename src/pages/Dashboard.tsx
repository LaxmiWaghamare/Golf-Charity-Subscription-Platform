import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { doc, updateDoc, collection, onSnapshot, query, where, getDocs, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import { Trophy, Heart, Calendar, Star, Plus, Trash2, ArrowRight, CheckCircle2, AlertCircle, Target, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

interface DashboardProps {
  user: User;
  userProfile: any;
}

export default function Dashboard({ user, userProfile }: DashboardProps) {
  const [scores, setScores] = useState<any[]>(userProfile?.scores || []);
  const [newScore, setNewScore] = useState<string>('');
  const [charities, setCharities] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('success')) {
      toast.success('Subscription successful! Welcome to the club.');
      window.history.replaceState({}, '', window.location.pathname);
    }
    if (params.get('canceled')) {
      toast.error('Subscription canceled.');
      window.history.replaceState({}, '', window.location.pathname);
    }

    const unsubscribe = onSnapshot(collection(db, 'charities'), (snapshot) => {
      setCharities(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const handleAddScore = async () => {
    const scoreNum = parseInt(newScore);
    if (isNaN(scoreNum) || scoreNum < 1 || scoreNum > 45) {
      toast.error('Score must be between 1 and 45');
      return;
    }

    setLoading(true);
    try {
      const updatedScores = [...scores, { score: scoreNum, date: new Date().toISOString() }]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 5);

      await updateDoc(doc(db, 'users', user.uid), {
        scores: updatedScores
      });
      setScores(updatedScores);
      setNewScore('');
      toast.success('Score added successfully');
    } catch (error) {
      handleFirestoreError(error, 'update', `users/${user.uid}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCharity = async (charityId: string) => {
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        charityId,
        charityPercentage: userProfile?.charityPercentage || 10
      });
      toast.success('Charity selected successfully');
    } catch (error) {
      handleFirestoreError(error, 'update', `users/${user.uid}`);
    }
  };

  const handleUpdatePercentage = async (percentage: number) => {
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        charityPercentage: percentage
      });
      toast.success('Donation percentage updated');
    } catch (error) {
      handleFirestoreError(error, 'update', `users/${user.uid}`);
    }
  };

  const handleSubscribe = async (plan: 'monthly' | 'yearly') => {
    setLoading(true);
    try {
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          priceId: plan === 'monthly' ? process.env.STRIPE_MONTHLY_PRICE_ID : process.env.STRIPE_YEARLY_PRICE_ID,
          userId: user.uid,
          email: user.email
        })
      });
      const { url } = await response.json();
      if (url) window.location.href = url;
    } catch (error) {
      console.error('Subscription error:', error);
      toast.error('Failed to initiate subscription');
    } finally {
      setLoading(false);
    }
  };

  const selectedCharity = charities.find(c => c.id === userProfile?.charityId);

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Subscription Status */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-8 rounded-[32px] bg-white/5 border border-white/10 relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
              <Star className="w-24 h-24 text-orange-500" />
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-6">
                <div className={cn(
                  "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest",
                  userProfile?.subscriptionStatus === 'active' ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"
                )}>
                  {userProfile?.subscriptionStatus || 'Inactive'}
                </div>
                {userProfile?.renewalDate && (
                  <div className="text-sm text-white/40 flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Renews: {new Date(userProfile.renewalDate).toLocaleDateString()}
                  </div>
                )}
              </div>
              <h2 className="text-3xl font-bold mb-4">Subscription Plan</h2>
              <p className="text-white/60 mb-8 max-w-md">
                Manage your subscription to continue participating in monthly draws and supporting your chosen charity.
              </p>
              {userProfile?.subscriptionStatus !== 'active' && (
                <div className="flex flex-wrap gap-4">
                  <button
                    onClick={() => handleSubscribe('monthly')}
                    disabled={loading}
                    className="px-6 py-3 rounded-full bg-orange-500 text-black font-bold hover:bg-orange-400 transition-all disabled:opacity-50"
                  >
                    Monthly Plan ($19/mo)
                  </button>
                  <button
                    onClick={() => handleSubscribe('yearly')}
                    disabled={loading}
                    className="px-6 py-3 rounded-full bg-white text-black font-bold hover:bg-white/90 transition-all disabled:opacity-50"
                  >
                    Yearly Plan ($190/yr)
                  </button>
                </div>
              )}
            </div>
          </motion.div>

          {/* Score Management */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="p-8 rounded-[32px] bg-white/5 border border-white/10"
          >
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold flex items-center gap-3">
                <Target className="w-6 h-6 text-orange-500" />
                Latest Scores
              </h2>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={newScore}
                  onChange={(e) => setNewScore(e.target.value)}
                  placeholder="1-45"
                  className="w-20 px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-orange-500 transition-colors"
                />
                <button
                  onClick={handleAddScore}
                  disabled={loading || scores.length >= 5 && false} // Rolling logic handles this
                  className="p-2 rounded-xl bg-orange-500 text-black hover:bg-orange-400 transition-all disabled:opacity-50"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {scores.length > 0 ? (
                scores.map((s, i) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/[0.08] transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-500 font-bold">
                        {s.score}
                      </div>
                      <div>
                        <div className="text-sm font-bold uppercase tracking-widest text-white/40">Stableford Score</div>
                        <div className="text-xs text-white/20">{new Date(s.date).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-green-500/40" />
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-white/20 uppercase tracking-widest text-sm font-bold">
                  No scores entered yet
                </div>
              )}
            </div>
            {scores.length < 5 && (
              <div className="mt-6 flex items-center gap-2 text-xs text-orange-500/60 font-medium uppercase tracking-widest">
                <AlertCircle className="w-4 h-4" />
                Enter {5 - scores.length} more scores to complete your profile
              </div>
            )}
          </motion.div>

          {/* Payment History */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="p-8 rounded-[32px] bg-white/5 border border-white/10"
          >
            <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
              <Calendar className="w-6 h-6 text-orange-500" />
              Payment History
            </h2>
            <div className="space-y-4">
              {userProfile?.paymentHistory && userProfile.paymentHistory.length > 0 ? (
                userProfile.paymentHistory.map((payment: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center text-green-500 font-bold">
                        $
                      </div>
                      <div>
                        <div className="text-sm font-bold uppercase tracking-widest">{payment.plan} Subscription</div>
                        <div className="text-xs text-white/20">{new Date(payment.date).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <div className="text-lg font-bold text-orange-500">
                      ${payment.amount}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-white/20 uppercase tracking-widest text-sm font-bold">
                  No payment history found
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Charity Selection */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="p-8 rounded-[32px] bg-white/5 border border-white/10"
          >
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
              <Heart className="w-6 h-6 text-orange-500" />
              Your Charity
            </h2>
            {selectedCharity ? (
              <div className="space-y-6">
                <div className="aspect-video rounded-2xl overflow-hidden relative group">
                  <img
                    src={selectedCharity.image || `https://picsum.photos/seed/${selectedCharity.id}/400/225`}
                    alt={selectedCharity.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="text-lg font-bold">{selectedCharity.name}</div>
                    <div className="text-xs text-white/60 uppercase tracking-widest">Selected Recipient</div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-white/40">
                    <span>Donation Percentage</span>
                    <span className="text-orange-500">{userProfile?.charityPercentage || 10}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="50"
                    step="5"
                    value={userProfile?.charityPercentage || 10}
                    onChange={(e) => handleUpdatePercentage(parseInt(e.target.value))}
                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-orange-500"
                  />
                  <p className="text-[10px] text-white/20 leading-relaxed">
                    Choose how much of your subscription fee goes to charity (min 10%).
                  </p>
                </div>

                <button
                  onClick={() => handleSelectCharity('')}
                  className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-sm font-bold hover:bg-white/10 transition-colors"
                >
                  Change Charity
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-white/40 leading-relaxed">
                  Select a charity to support. 10% of your subscription goes directly to them.
                </p>
                <div className="max-h-[300px] overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                  {charities.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => handleSelectCharity(c.id)}
                      className="w-full p-4 rounded-2xl bg-white/5 border border-white/5 text-left hover:bg-white/10 transition-colors flex items-center justify-between group"
                    >
                      <span className="font-bold">{c.name}</span>
                      <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* Winnings Overview */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="p-8 rounded-[32px] bg-white/5 border border-white/10 relative overflow-hidden"
          >
            <div className="absolute -top-6 -right-6 p-8 opacity-5">
              <Trophy className="w-32 h-32 text-orange-500" />
            </div>

            <div className="relative z-10">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <Trophy className="w-6 h-6 text-orange-500" />
                Winnings & Payouts
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
                <div className="p-6 rounded-2xl bg-orange-500 text-black">
                  <div className="text-[10px] uppercase tracking-widest font-black opacity-40 mb-1">Total Winnings</div>
                  <div className="text-4xl font-black tracking-tighter">
                    ${userProfile?.totalWinnings?.toLocaleString() || '0'}
                  </div>
                </div>

                <div className="p-6 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-center">
                  <div className="text-[10px] uppercase tracking-widest font-bold text-white/40 mb-2">Payment Status</div>
                  <div className="flex items-center gap-2">
                    {userProfile?.paymentStatus === 'paid' ? (
                      <div className="flex items-center gap-2 text-green-500 font-bold text-sm uppercase tracking-widest">
                        <CheckCircle2 className="w-4 h-4" />
                        Paid
                      </div>
                    ) : userProfile?.paymentStatus === 'under_review' ? (
                      <div className="flex items-center gap-2 text-blue-400 font-bold text-sm uppercase tracking-widest">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Under Review
                      </div>
                    ) : userProfile?.paymentStatus === 'pending_proof' ? (
                      <div className="flex items-center gap-2 text-orange-500 font-bold text-sm uppercase tracking-widest">
                        <AlertCircle className="w-4 h-4" />
                        Action Required
                      </div>
                    ) : (
                      <div className="text-white/20 font-bold text-sm uppercase tracking-widest">
                        No Active Payouts
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {userProfile?.paymentStatus === 'pending_proof' && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-6 rounded-2xl bg-orange-500/10 border border-orange-500/20"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-orange-500 text-black">
                      <Plus className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-sm font-bold mb-1">Upload Score Proof</h3>
                      <p className="text-xs text-white/40 mb-4 leading-relaxed">
                        To process your payout, please provide a link to a screenshot of your official scores.
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="https://example.com/screenshot.jpg"
                          className="flex-1 px-4 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-orange-500 transition-colors text-sm"
                          onBlur={async (e) => {
                            if (e.target.value && e.target.value.startsWith('http')) {
                              try {
                                await updateDoc(doc(db, 'users', user.uid), {
                                  proofUrl: e.target.value,
                                  paymentStatus: 'under_review'
                                });
                                toast.success('Proof submitted for review');
                              } catch (error) {
                                handleFirestoreError(error, 'update', `users/${user.uid}`);
                              }
                            } else if (e.target.value) {
                              toast.error('Please enter a valid URL starting with http');
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {userProfile?.paymentStatus === 'under_review' && (
                <div className="p-6 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500 text-white">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-blue-400">Verification in Progress</h3>
                    <p className="text-xs text-white/40 leading-relaxed">
                      Our team is currently reviewing your submitted proof. This usually takes 24-48 hours.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
