import { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, addDoc, deleteDoc, getDocs, query, where } from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import { Users, Trophy, Heart, Settings, Plus, Trash2, CheckCircle2, XCircle, BarChart3, ArrowRight, Save, Edit2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<'users' | 'draws' | 'charities' | 'winners' | 'reports'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [draws, setDraws] = useState<any[]>([]);
  const [charities, setCharities] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubDraws = onSnapshot(collection(db, 'draws'), (snapshot) => {
      setDraws(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubCharities = onSnapshot(collection(db, 'charities'), (snapshot) => {
      setCharities(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubUsers();
      unsubDraws();
      unsubCharities();
    };
  }, []);

  const handleRunDraw = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/run-draw', { method: 'POST' });
      const { winningNumbers } = await response.json();

      // Calculate winners
      const activeUsers = users.filter(u => u.subscriptionStatus === 'active' && u.scores?.length === 5);
      const winners: any[] = [];
      
      const prizePool = {
        total: activeUsers.length * 10,
        match5: 1000,
        match4: 100,
        match3: 20
      };

      for (const user of activeUsers) {
        const userScores = user.scores.map((s: any) => s.score);
        const matches = userScores.filter((s: number) => winningNumbers.includes(s)).length;

        if (matches >= 3) {
          let prizeAmount = 0;
          if (matches === 5) prizeAmount = prizePool.match5;
          else if (matches === 4) prizeAmount = prizePool.match4;
          else if (matches === 3) prizeAmount = prizePool.match3;

          winners.push({
            uid: user.uid,
            displayName: user.displayName,
            matchType: matches,
            prizeAmount,
            status: 'pending'
          });

          // Update user's total winnings and set payment status
          const userRef = doc(db, 'users', user.id);
          await updateDoc(userRef, {
            totalWinnings: (user.totalWinnings || 0) + prizeAmount,
            paymentStatus: 'pending_proof'
          });
        }
      }

      const newDraw = {
        month: new Date().getMonth() + 1,
        year: new Date().getFullYear(),
        winningNumbers,
        published: false,
        prizePool,
        winners
      };

      await addDoc(collection(db, 'draws'), newDraw);
      toast.success(`Draw completed! ${winners.length} winners found.`);
    } catch (error) {
      handleFirestoreError(error, 'create', 'draws');
    } finally {
      setLoading(false);
    }
  };

  const handlePublishDraw = async (drawId: string) => {
    try {
      await updateDoc(doc(db, 'draws', drawId), { published: true });
      toast.success('Draw results published');
    } catch (error) {
      handleFirestoreError(error, 'update', `draws/${drawId}`);
    }
  };

  const handleAddCharity = async () => {
    const name = prompt('Charity Name:');
    const description = prompt('Description:');
    if (!name || !description) return;

    try {
      await addDoc(collection(db, 'charities'), {
        name,
        description,
        image: `https://picsum.photos/seed/${Math.random()}/800/450`,
        upcomingEvents: []
      });
      toast.success('Charity added');
    } catch (error) {
      handleFirestoreError(error, 'create', 'charities');
    }
  };

  const handleDeleteCharity = async (id: string) => {
    if (!confirm('Are you sure?')) return;
    try {
      await deleteDoc(doc(db, 'charities', id));
      toast.success('Charity deleted');
    } catch (error) {
      handleFirestoreError(error, 'delete', `charities/${id}`);
    }
  };

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar Navigation */}
        <div className="md:w-64 space-y-2">
          {[
            { id: 'users', label: 'Users', icon: Users },
            { id: 'draws', label: 'Draws', icon: Trophy },
            { id: 'charities', label: 'Charities', icon: Heart },
            { id: 'winners', label: 'Winners', icon: CheckCircle2 },
            { id: 'reports', label: 'Reports', icon: BarChart3 },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all",
                activeTab === tab.id ? "bg-orange-500 text-black" : "text-white/40 hover:text-white hover:bg-white/5"
              )}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-[600px] p-8 rounded-[32px] bg-white/5 border border-white/10">
          <AnimatePresence mode="wait">
            {activeTab === 'users' && (
              <motion.div
                key="users"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-3xl font-bold tracking-tighter uppercase">User Management</h2>
                  <div className="text-sm text-white/40 font-bold uppercase tracking-widest">
                    Total Users: {users.length}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/10 text-xs font-bold uppercase tracking-widest text-white/40">
                        <th className="pb-4">User</th>
                        <th className="pb-4">Status</th>
                        <th className="pb-4">Plan</th>
                        <th className="pb-4">Scores</th>
                        <th className="pb-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {users.map((u) => (
                        <tr key={u.id} className="group">
                          <td className="py-4">
                            <div className="flex items-center gap-3">
                              <img src={u.photoURL || `https://ui-avatars.com/api/?name=${u.displayName}`} className="w-8 h-8 rounded-full" />
                              <div>
                                <div className="font-bold">{u.displayName || 'Anonymous'}</div>
                                <div className="text-xs text-white/40">{u.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4">
                            <span className={cn(
                              "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                              u.subscriptionStatus === 'active' ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"
                            )}>
                              {u.subscriptionStatus || 'Inactive'}
                            </span>
                          </td>
                          <td className="py-4 text-sm text-white/60 uppercase font-medium">{u.plan || '-'}</td>
                          <td className="py-4 text-sm text-white/60">{u.scores?.length || 0}/5</td>
                          <td className="py-4">
                            <button className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors">
                              <Edit2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === 'draws' && (
              <motion.div
                key="draws"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-3xl font-bold tracking-tighter uppercase">Draw Management</h2>
                  <button
                    onClick={handleRunDraw}
                    disabled={loading}
                    className="px-6 py-3 rounded-full bg-orange-500 text-black font-bold hover:bg-orange-400 transition-all disabled:opacity-50 flex items-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    Run Simulation
                  </button>
                </div>

                <div className="grid gap-4">
                  {draws.sort((a, b) => b.year - a.year || b.month - a.month).map((d) => (
                    <div key={d.id} className="p-6 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between group">
                      <div className="flex items-center gap-8">
                        <div>
                          <div className="text-xs text-white/40 font-bold uppercase tracking-widest mb-1">Period</div>
                          <div className="text-lg font-bold">{new Date(d.year, d.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}</div>
                        </div>
                        <div>
                          <div className="text-xs text-white/40 font-bold uppercase tracking-widest mb-1">Winning Numbers</div>
                          <div className="flex gap-2">
                            {d.winningNumbers?.map((n: number, i: number) => (
                              <div key={i} className="w-8 h-8 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 font-bold text-sm">
                                {n}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-white/40 font-bold uppercase tracking-widest mb-1">Status</div>
                          <span className={cn(
                            "px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                            d.published ? "bg-green-500/20 text-green-500" : "bg-yellow-500/20 text-yellow-500"
                          )}>
                            {d.published ? 'Published' : 'Draft'}
                          </span>
                        </div>
                      </div>
                      {!d.published && (
                        <button
                          onClick={() => handlePublishDraw(d.id)}
                          className="px-4 py-2 rounded-xl bg-white text-black text-xs font-bold hover:bg-white/90 transition-colors"
                        >
                          Publish Results
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'charities' && (
              <motion.div
                key="charities"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-3xl font-bold tracking-tighter uppercase">Charity Directory</h2>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={async () => {
                        const initialCharities = [
                          { name: 'Golf for Good', description: 'Supporting youth golf programs in underprivileged communities.' },
                          { name: 'Green Fairways Foundation', description: 'Environmental conservation for golf courses and beyond.' },
                          { name: 'The Birdie Project', description: 'Providing medical aid to veterans through golf therapy.' }
                        ];
                        for (const c of initialCharities) {
                          await addDoc(collection(db, 'charities'), {
                            ...c,
                            image: `https://picsum.photos/seed/${c.name}/800/450`,
                            upcomingEvents: []
                          });
                        }
                        toast.success('Initial charities seeded');
                      }}
                      className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-colors"
                    >
                      Seed Initial Data
                    </button>
                    <button
                      onClick={handleAddCharity}
                      className="px-6 py-3 rounded-full bg-orange-500 text-black font-bold hover:bg-orange-400 transition-all flex items-center gap-2"
                    >
                      <Plus className="w-5 h-5" />
                      Add Charity
                    </button>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {charities.map((c) => (
                    <div key={c.id} className="p-6 rounded-2xl bg-white/5 border border-white/5 group hover:bg-white/[0.08] transition-all">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <img src={c.image || `https://picsum.photos/seed/${c.id}/100/100`} className="w-12 h-12 rounded-xl object-cover" />
                          <div>
                            <h3 className="font-bold text-lg">{c.name}</h3>
                            <div className="text-xs text-white/40 uppercase tracking-widest font-bold">Partner Charity</div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteCharity(c.id)}
                          className="p-2 rounded-lg hover:bg-red-500/20 text-white/20 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-sm text-white/60 line-clamp-2 leading-relaxed mb-4">{c.description}</p>
                      <button className="w-full py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-colors">
                        Edit Profile
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'winners' && (
              <motion.div
                key="winners"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <h2 className="text-3xl font-bold tracking-tighter uppercase mb-8">Winner Verification</h2>
                <div className="space-y-4">
                  {users.filter(u => u.paymentStatus === 'under_review').map((u) => (
                    <div key={u.id} className="p-6 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <img src={u.photoURL} className="w-10 h-10 rounded-full" />
                        <div>
                          <div className="font-bold">{u.displayName}</div>
                          <div className="text-xs text-white/40">
                            Winnings: <span className="text-orange-500 font-bold">${u.totalWinnings}</span> | 
                            Proof: <a href={u.proofUrl} target="_blank" className="text-orange-500 underline">View Screenshot</a>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            await updateDoc(doc(db, 'users', u.id), { paymentStatus: 'paid' });
                            toast.success('Payout marked as paid');
                          }}
                          className="px-4 py-2 rounded-xl bg-green-500 text-black text-xs font-bold hover:bg-green-400 transition-colors"
                        >
                          Approve & Pay
                        </button>
                        <button
                          onClick={async () => {
                            await updateDoc(doc(db, 'users', u.id), { paymentStatus: 'pending_proof' });
                            toast.error('Proof rejected');
                          }}
                          className="px-4 py-2 rounded-xl bg-red-500 text-black text-xs font-bold hover:bg-red-400 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                  {users.filter(u => u.paymentStatus === 'under_review').length === 0 && (
                    <div className="text-center py-12 text-white/20 uppercase tracking-widest text-sm font-bold">
                      No pending verifications
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'reports' && (
              <motion.div
                key="reports"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <h2 className="text-3xl font-bold tracking-tighter uppercase mb-8">Analytics & Reports</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { label: 'Total Revenue', value: '$45,230', icon: BarChart3 },
                    { label: 'Charity Payouts', value: '$4,523', icon: Heart },
                    { label: 'Prize Pool', value: '$18,092', icon: Trophy },
                  ].map((stat, i) => (
                    <div key={i} className="p-8 rounded-3xl bg-white/5 border border-white/5">
                      <stat.icon className="w-8 h-8 text-orange-500 mb-4" />
                      <div className="text-xs text-white/40 font-bold uppercase tracking-widest mb-1">{stat.label}</div>
                      <div className="text-3xl font-bold tracking-tight">{stat.value}</div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
