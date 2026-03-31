import { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from './firebase';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot, updateDoc } from 'firebase/firestore';
import { Trophy, Plus, LogOut, LayoutDashboard, User, Dumbbell, ChevronRight, Calendar, CheckCircle2, TrendingUp, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import Dashboard from './components/Dashboard';
import CreateChallenge from './components/CreateChallenge';
import ChallengeDetails from './components/ChallengeDetails';
import Profile from './components/Profile';
import Leaderboard from './components/Leaderboard';
import CombatLog from './components/CombatLog';
import { UserProfile } from './types';

export default function App() {
  const [user, loading] = useAuthState(auth);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [view, setView] = useState<'dashboard' | 'create' | 'details' | 'profile' | 'community'>('dashboard');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const userRef = doc(db, 'users', user.uid);
      const unsubscribe = onSnapshot(userRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          // Migration for existing users who might be missing new RPG fields
          if (data.xp === undefined || data.level === undefined || data.badgeCount === undefined || data.gold === undefined) {
            const initialBadges = data.badges?.length || 0;
            const initialXp = initialBadges * 100; // Award 100 XP per existing badge
            updateDoc(userRef, {
              xp: data.xp ?? initialXp,
              level: data.level ?? 1,
              badgeCount: data.badgeCount ?? initialBadges,
              streak: data.streak ?? 0,
              gold: data.gold ?? 50, // Start existing users with 50 gold
              unlockedPerks: data.unlockedPerks ?? []
            });
          }
          setUserProfile(data);
        } else {
          // Sync new user
          const syncUser = async () => {
            const newProfile: UserProfile = {
              uid: user.uid,
              displayName: user.displayName || 'Anonymous',
              email: user.email || '',
              photoURL: user.photoURL || undefined,
              badges: [],
              badgeCount: 0,
              warriorClass: 'None',
              streak: 0,
              xp: 0,
              level: 1,
              gold: 100, // Start new users with 100 gold
              unlockedPerks: [],
              createdAt: new Date().toISOString(),
            };
            await setDoc(userRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
            });
          };
          syncUser();
        }
      });
      return () => unsubscribe();
    } else {
      setUserProfile(null);
    }
  }, [user]);

  const handleLogin = () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider);
  };

  const handleLogout = () => {
    signOut(auth);
    setView('dashboard');
  };

  const [levelUp, setLevelUp] = useState<number | null>(null);

  const navigateToChallenge = (id: string) => {
    setSelectedChallengeId(id);
    setView('details');
  };

  useEffect(() => {
    const handleNavigate = (e: any) => {
      const targetView = e.detail;
      if (['create', 'dashboard', 'profile', 'community'].includes(targetView)) {
        setView(targetView as any);
      }
    };
    const handleLevelUp = (e: any) => {
      setLevelUp(e.detail.level);
      setTimeout(() => setLevelUp(null), 5000);
    };
    window.addEventListener('navigate', handleNavigate);
    window.addEventListener('level-up', handleLevelUp);
    return () => {
      window.removeEventListener('navigate', handleNavigate);
      window.removeEventListener('level-up', handleLevelUp);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#E4E3E0] flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Dumbbell className="w-12 h-12 text-[#141414]" />
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#E4E3E0] flex flex-col items-center justify-center p-6 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-[#141414] p-2 rounded-lg">
              <Trophy className="w-8 h-8 text-[#E4E3E0]" />
            </div>
            <h1 className="text-3xl font-black uppercase tracking-tighter text-[#141414]">FitQuest</h1>
          </div>
          <p className="text-[#141414] opacity-70 mb-8 font-medium leading-relaxed">
            Level up your fitness. Create challenges, track daily progress, and compete with friends in a brutalist fitness arena.
          </p>
          <button
            onClick={handleLogin}
            className="w-full bg-[#141414] text-[#E4E3E0] py-4 px-6 font-bold uppercase tracking-widest hover:bg-[#333] transition-colors flex items-center justify-center gap-3"
          >
            Start Your Quest
            <ChevronRight className="w-5 h-5" />
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans">
      {/* Header */}
      <header className="border-b-2 border-[#141414] bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div 
            className="flex items-center gap-2 cursor-pointer group" 
            onClick={() => setView('dashboard')}
          >
            <Trophy className="w-6 h-6 group-hover:animate-bounce" />
            <span className="font-black uppercase tracking-tighter text-xl glitch-hover">FitQuest</span>
          </div>
          
          <div className="flex items-center gap-4">
            <nav className="hidden md:flex items-center gap-6 mr-6">
              <button 
                onClick={() => setView('dashboard')}
                className={cn(
                  "text-xs font-black uppercase tracking-widest hover:opacity-100 transition-opacity",
                  view === 'dashboard' ? "opacity-100 underline decoration-2 underline-offset-4" : "opacity-40"
                )}
              >
                Arena
              </button>
              <button 
                onClick={() => setView('community')}
                className={cn(
                  "text-xs font-black uppercase tracking-widest hover:opacity-100 transition-opacity",
                  view === 'community' ? "opacity-100 underline decoration-2 underline-offset-4" : "opacity-40"
                )}
              >
                Community
              </button>
            </nav>

            <button 
              onClick={() => setView('create')}
              className="hidden sm:flex items-center gap-2 bg-[#141414] text-[#E4E3E0] px-4 py-2 font-bold uppercase text-xs tracking-widest hover:bg-[#333] transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Challenge
            </button>
            <div className="h-8 w-[2px] bg-[#141414] opacity-10 mx-2 hidden sm:block" />
            <div className="flex items-center gap-3">
              <div 
                className="text-right hidden sm:block cursor-pointer hover:opacity-70 transition-opacity"
                onClick={() => setView('profile')}
              >
                <p className="text-xs font-black uppercase tracking-tighter leading-none">
                  {userProfile?.displayName}
                </p>
                <p className="text-[10px] font-mono opacity-50">
                  {userProfile?.badges?.length || 0} Badges
                </p>
              </div>
              <img 
                src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                className="w-8 h-8 border-2 border-[#141414] rounded-full cursor-pointer hover:scale-110 transition-transform"
                alt="Profile"
                onClick={() => setView('profile')}
              />
              <button 
                onClick={handleLogout}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
        <AnimatePresence>
          {levelUp && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0, y: 50 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.5, opacity: 0, y: 50 }}
              className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[200] bg-yellow-500 text-[#141414] p-8 border-4 border-[#141414] shadow-[12px_12px_0px_0px_rgba(20,20,20,1)] text-center"
            >
              <Trophy className="w-16 h-16 mx-auto mb-4 animate-bounce" />
              <h2 className="text-5xl font-black uppercase tracking-tighter mb-2">Level Up!</h2>
              <p className="text-xl font-black uppercase tracking-widest">You reached Level {levelUp}</p>
              <div className="mt-4 text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">Warrior Ascended</div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <Dashboard onSelectChallenge={navigateToChallenge} userProfile={userProfile} />
            </motion.div>
          )}
          {view === 'create' && (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <CreateChallenge onCancel={() => setView('dashboard')} onSuccess={() => setView('dashboard')} />
            </motion.div>
          )}
          {view === 'details' && selectedChallengeId && (
            <motion.div
              key="details"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
            >
              <ChallengeDetails 
                challengeId={selectedChallengeId} 
                onBack={() => setView('dashboard')} 
              />
            </motion.div>
          )}
          {view === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Profile 
                userProfile={userProfile} 
                onBack={() => setView('dashboard')}
                onSelectChallenge={navigateToChallenge}
              />
            </motion.div>
          )}
          {view === 'community' && (
            <motion.div
              key="community"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-8"
            >
              <Leaderboard />
              <CombatLog />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Nav */}
      <div className="sm:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
        <div className="bg-[#141414] text-[#E4E3E0] flex items-center gap-2 p-2 rounded-2xl shadow-2xl border-2 border-white/20 backdrop-blur-lg">
          <button 
            onClick={() => setView('dashboard')}
            className={cn(
              "p-3 rounded-xl transition-colors",
              view === 'dashboard' ? "bg-white text-[#141414]" : "hover:bg-white/10"
            )}
          >
            <LayoutDashboard className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setView('community')}
            className={cn(
              "p-3 rounded-xl transition-colors",
              view === 'community' ? "bg-white text-[#141414]" : "hover:bg-white/10"
            )}
          >
            <Activity className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setView('create')}
            className={cn(
              "p-3 rounded-xl transition-colors",
              view === 'create' ? "bg-white text-[#141414]" : "hover:bg-white/10"
            )}
          >
            <Plus className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setView('profile')}
            className={cn(
              "p-3 rounded-xl transition-colors",
              view === 'profile' ? "bg-white text-[#141414]" : "hover:bg-white/10"
            )}
          >
            <User className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
