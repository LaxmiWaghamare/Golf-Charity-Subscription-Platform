import { useState } from 'react';
import { motion } from 'motion/react';
import { Trophy, Heart, Target, ArrowRight, Star, Users, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import AuthModal from '../components/AuthModal';

export default function LandingPage() {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  return (
    <div className="relative overflow-hidden">
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
      />
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center pt-20">
        {/* Atmospheric Background */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-orange-500/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[150px] animate-pulse delay-1000" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest text-orange-500 mb-6">
                <Star className="w-3 h-3" />
                The New Way to Play Golf
              </div>
              <h1 className="text-6xl md:text-8xl font-bold tracking-tighter leading-[0.9] mb-8">
                PLAY GOLF.<br />
                <span className="text-orange-500">WIN BIG.</span><br />
                GIVE BACK.
              </h1>
              <p className="text-xl text-white/60 mb-10 max-w-xl leading-relaxed">
                Join the ultimate golf subscription platform. Track your performance, enter monthly prize draws, and support your favorite charities with every swing.
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <button
                  onClick={() => setIsAuthModalOpen(true)}
                  className="w-full sm:w-auto px-8 py-4 rounded-full bg-orange-500 text-black font-bold text-lg hover:bg-orange-400 transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                >
                  Join the Platform
                  <ArrowRight className="w-5 h-5" />
                </button>
                <Link
                  to="/#how-it-works"
                  className="w-full sm:w-auto px-8 py-4 rounded-full bg-white/5 border border-white/10 text-white font-bold text-lg hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                >
                  Learn More
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 border-y border-white/5 bg-white/[0.02]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
            {[
              { label: 'Total Prize Pool', value: '$250k+', icon: Trophy },
              { label: 'Charity Donations', value: '$1.2M+', icon: Heart },
              { label: 'Active Golfers', value: '15,000+', icon: Users },
              { label: 'Partner Charities', value: '45+', icon: Globe },
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <stat.icon className="w-6 h-6 text-orange-500" />
                </div>
                <div className="text-3xl font-bold mb-1 tracking-tight">{stat.value}</div>
                <div className="text-xs uppercase tracking-widest text-white/40 font-bold">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="how-it-works" className="py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-24">
            <h2 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6 uppercase">How it Works</h2>
            <p className="text-white/40 max-w-2xl mx-auto text-lg">
              A simple three-step process to elevate your golf game and make a real difference in the world.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: 'Subscribe & Select',
                desc: 'Choose your plan and select a charity you want to support. 10% of your fee goes directly to them.',
                icon: Target,
              },
              {
                title: 'Play & Track',
                desc: 'Enter your latest 5 Stableford scores. Our rolling system keeps your performance data fresh.',
                icon: Star,
              },
              {
                title: 'Win & Give',
                desc: 'Participate in monthly draws based on your scores. Win cash prizes while supporting your cause.',
                icon: Trophy,
              },
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.2 }}
                className="p-8 rounded-[32px] bg-white/5 border border-white/10 hover:bg-white/[0.08] transition-all group"
              >
                <div className="w-16 h-16 bg-orange-500 rounded-2xl flex items-center justify-center mb-8 group-hover:rotate-6 transition-transform">
                  <feature.icon className="w-8 h-8 text-black" />
                </div>
                <h3 className="text-2xl font-bold mb-4">{feature.title}</h3>
                <p className="text-white/60 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white/20 text-sm font-medium tracking-widest uppercase">
          &copy; 2026 Golf Hero Platform. All Rights Reserved.
        </div>
      </footer>
    </div>
  );
}
