import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy, collectionGroup, getDoc, doc, limit, updateDoc, increment } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Challenge, UserProfile } from '../types';
import ChallengeCard from './ChallengeCard';
import CombatLog from './CombatLog';
import BountyBoard from './BountyBoard';
import WarriorShop from './WarriorShop';
import { Search, Filter, Trophy, Zap, TrendingUp, Shield, Footprints, Mountain, Star, Megaphone, Swords, ChevronRight, Flame, ShoppingBag, Gift, Coins } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  onSelectChallenge: (id: string) => void;
  userProfile: UserProfile | null;
}

const ANNOUNCEMENTS = [
  "WARRIOR: THE ARENA IS WATCHING YOUR EVERY MOVE.",
  "NEW BOUNTIES HAVE BEEN POSTED IN THE NORTH WING.",
  "REMEMBER: PAIN IS JUST XP LEAVING THE BODY.",
  "THE CURRENT CHAMPION HAS HELD THE THRONE FOR 12 DAYS.",
  "FORGE YOUR LEGACY ONE REP AT A TIME."
];

export default function Dashboard({ onSelectChallenge, userProfile }: DashboardProps) {
  const [allChallenges, setAllChallenges] = useState<Challenge[]>([]);
  const [joinedChallenges, setJoinedChallenges] = useState<Challenge[]>([]);
  const [topWarriors, setTopWarriors] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'my'>('all');
  const [announcement] = useState(() => ANNOUNCEMENTS[Math.floor(Math.random() * ANNOUNCEMENTS.length)]);
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [showLoginBonus, setShowLoginBonus] = useState(false);
  const [claimingBonus, setClaimingBonus] = useState(false);

  useEffect(() => {
    if (!userProfile || !auth.currentUser) return;

    const today = new Date().toISOString().split('T')[0];
    if (userProfile.lastLoginDate !== today) {
      setShowLoginBonus(true);
    }
  }, [userProfile]);

  const handleClaimLoginBonus = async () => {
    if (!auth.currentUser || !userProfile) return;
    setClaimingBonus(true);

    const today = new Date().toISOString().split('T')[0];
    const userRef = doc(db, 'users', auth.currentUser.uid);

    try {
      await updateDoc(userRef, {
        gold: increment(25),
        xp: increment(50),
        lastLoginDate: today
      });
      setShowLoginBonus(false);
    } catch (error) {
      console.error('Failed to claim login bonus:', error);
    } finally {
      setClaimingBonus(false);
    }
  };

  useEffect(() => {
    // Fetch all public challenges
    const qAll = query(
      collection(db, 'challenges'),
      where('isPublic', '==', true),
      orderBy('createdAt', 'desc')
    );

    const unsubAll = onSnapshot(qAll, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Challenge[];
      setAllChallenges(data);
      if (filter === 'all') setLoading(false);
    });

    return () => unsubAll();
  }, [filter]);

  useEffect(() => {
    if (!auth.currentUser) return;

    // Fetch challenges where user is a participant
    const qJoined = query(
      collectionGroup(db, 'participants'),
      where('userUid', '==', auth.currentUser.uid)
    );

    const unsubJoined = onSnapshot(qJoined, async (snapshot) => {
      const challengeIds = snapshot.docs.map(doc => doc.data().challengeId);
      const uniqueIds = Array.from(new Set(challengeIds));
      
      if (uniqueIds.length === 0) {
        setJoinedChallenges([]);
        if (filter === 'my') setLoading(false);
        return;
      }

      const challengesData = await Promise.all(uniqueIds.map(async (id) => {
        const challengeDoc = await getDoc(doc(db, 'challenges', id));
        if (challengeDoc.exists()) {
          return { id: challengeDoc.id, ...challengeDoc.data() } as Challenge;
        }
        return null;
      }));

      setJoinedChallenges(challengesData.filter((c): c is Challenge => c !== null));
      if (filter === 'my') setLoading(false);
    });

    return () => unsubJoined();
  }, [filter]);

  useEffect(() => {
    const qTop = query(
      collection(db, 'users'),
      orderBy('badgeCount', 'desc'),
      limit(3)
    );
    const unsubTop = onSnapshot(qTop, (snapshot) => {
      setTopWarriors(snapshot.docs.map(doc => doc.data() as UserProfile));
    });
    return () => unsubTop();
  }, []);

  const featuredQuests = allChallenges.slice(0, 2);
  const featuredIds = new Set(featuredQuests.map(q => q.id));

  const filteredChallenges = (filter === 'all' ? allChallenges : joinedChallenges).filter(c => {
    const matchesSearch = c.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.category?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // If we're on 'all' and no search, exclude featured from the main list
    if (filter === 'all' && !searchTerm && featuredIds.has(c.id)) {
      return false;
    }
    
    return matchesSearch;
  });

  const xpToNextLevel = (userProfile?.level || 1) * 1000;
  const currentXp = userProfile?.xp || 0;
  const progressPercent = Math.min(100, (currentXp / xpToNextLevel) * 100);

  const getWarriorTitle = (level: number) => {
    if (level >= 51) return 'Legend';
    if (level >= 21) return 'Elite';
    if (level >= 11) return 'Veteran';
    if (level >= 6) return 'Warrior';
    return 'Novice';
  };

  const warriorTitle = getWarriorTitle(userProfile?.level || 1);

  return (
    <div className="space-y-8">
      {/* Marquee Flair */}
      <div className="bg-[#141414] text-[#E4E3E0] py-2 overflow-hidden border-y-4 border-[#141414]">
        <div className="flex whitespace-nowrap animate-marquee gap-8">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="flex items-center gap-4 text-xs font-black uppercase tracking-widest">
              <Zap className="w-4 h-4 text-yellow-500 fill-current" />
              <span>The Arena is Open</span>
              <Trophy className="w-4 h-4" />
              <span>Level Up Your Fitness</span>
              <TrendingUp className="w-4 h-4" />
              <span>No Excuses, Only Results</span>
            </div>
          ))}
        </div>
      </div>

      {/* Hero / Stats Section */}
      <section className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 bg-[#141414] text-[#E4E3E0] p-8 border-2 border-[#141414] shadow-[8px_8px_0px_0px_rgba(20,20,20,0.2)] relative overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#E4E3E0 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex flex-col">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-widest bg-yellow-500 text-[#141414] px-2 py-0.5">
                    {warriorTitle}
                  </span>
                  {userProfile?.bountyStreak && userProfile.bountyStreak > 0 && (
                    <span className="text-[10px] font-black uppercase tracking-widest bg-orange-600 text-white px-2 py-0.5 flex items-center gap-1">
                      <Flame className="w-3 h-3" /> {userProfile.bountyStreak} Day Streak
                    </span>
                  )}
                </div>
                <h2 className="text-4xl font-black uppercase tracking-tighter">Your Arena</h2>
              </div>
              <div className="flex items-center gap-2 bg-white/10 px-3 py-1 border border-white/20">
                <Megaphone className="w-4 h-4 text-yellow-500" />
                <span className="text-[10px] font-black uppercase tracking-widest">{announcement}</span>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-4 mb-8">
              <button 
                onClick={() => setIsShopOpen(true)}
                className="flex items-center gap-2 bg-yellow-500 text-[#141414] px-4 py-2 text-[10px] font-black uppercase tracking-widest hover:bg-white transition-all shadow-[4px_4px_0px_0px_rgba(255,255,255,0.2)]"
              >
                <ShoppingBag className="w-4 h-4" />
                Warrior Shop
              </button>
              
              <div className="flex items-center gap-2 bg-white/5 px-4 py-2 border border-white/10">
                <Coins className="w-4 h-4 text-yellow-500" />
                <span className="text-xs font-black">{userProfile?.gold || 0} Gold</span>
              </div>
            </div>
            
            <p className="opacity-70 max-w-md mb-8">
              Welcome to the Arena, Warrior. You have {joinedChallenges.length} active {joinedChallenges.length === 1 ? 'quest' : 'quests'} and have earned {userProfile?.badgeCount || 0} {userProfile?.badgeCount === 1 ? 'badge' : 'badges'} in your journey. Track your progress daily and climb the ranks.
            </p>

            {/* Level Progress */}
            <div className="mb-8 max-w-xl">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="bg-yellow-500 text-[#141414] px-2 py-0.5 text-[10px] font-black uppercase">Level {userProfile?.level || 1}</span>
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-50">Arena Rank</span>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest opacity-50">{currentXp} / {xpToNextLevel} XP</span>
              </div>
              <div className="h-4 bg-white/10 border border-white/20 relative overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  className="absolute inset-0 bg-yellow-500"
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button 
                onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'profile' }))}
                className="bg-white/10 p-4 border border-white/20 hover:bg-white/20 transition-colors text-left"
              >
                <p className="text-[10px] uppercase tracking-widest opacity-50 mb-1">Active Quests</p>
                <p className="text-2xl font-black">{joinedChallenges.length}</p>
                <p className="text-[8px] font-black uppercase tracking-widest opacity-30 mt-1">View Active</p>
              </button>
              <button 
                onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'profile' }))}
                className="bg-white/10 p-4 border border-white/20 hover:bg-white/20 transition-colors text-left"
              >
                <p className="text-[10px] uppercase tracking-widest opacity-50 mb-1">Total Badges</p>
                <p className="text-2xl font-black">{userProfile?.badgeCount || 0}</p>
                <p className="text-[8px] font-black uppercase tracking-widest opacity-30 mt-1">View Hall of Fame</p>
              </button>
            </div>

            {joinedChallenges.length > 0 && (
              <div className="mt-8 pt-8 border-t border-white/10">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-yellow-500 mb-4">Current Objective</p>
                <div 
                  onClick={() => onSelectChallenge(joinedChallenges[0].id)}
                  className="group cursor-pointer flex items-center justify-between p-4 bg-white/5 border border-white/10 hover:bg-white/10 transition-all"
                >
                  <div>
                    <h4 className="font-black uppercase tracking-tighter text-lg group-hover:text-yellow-500 transition-colors">{joinedChallenges[0].title}</h4>
                    <p className="text-[10px] opacity-50 uppercase tracking-widest">Goal: {joinedChallenges[0].goal} {joinedChallenges[0].unit}</p>
                  </div>
                  <ChevronRight className="w-6 h-6 opacity-30 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="lg:col-span-1 space-y-6">
          <BountyBoard />
          <div className="bg-white p-6 border-2 border-[#141414] shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] flex flex-col justify-center items-center text-center">
            <Trophy className="w-10 h-10 mb-2" />
            <h3 className="font-black uppercase tracking-tighter text-lg">Daily Streak</h3>
            <p className="text-4xl font-black">{userProfile?.streak || 0}</p>
            <p className="text-[10px] uppercase tracking-widest opacity-50 mt-1">Days Strong</p>
          </div>
          <CombatLog />
          
          <div className="bg-white p-6 border-2 border-[#141414] shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
            <h3 className="font-black uppercase tracking-tighter text-lg mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Top Warriors
            </h3>
            <div className="space-y-4">
              {topWarriors.map((warrior, i) => (
                <div key={warrior.uid} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-black text-xs opacity-30">0{i + 1}</span>
                    <img 
                      src={warrior.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${warrior.uid}`} 
                      className="w-8 h-8 border-2 border-[#141414] rounded-full"
                      alt={warrior.displayName}
                    />
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-tighter leading-none">{warrior.displayName}</p>
                      <p className="text-[8px] opacity-50 uppercase tracking-widest mt-0.5">Level {warrior.level || 1}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-black">
                    <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />
                    {warrior.badgeCount || 0}
                  </div>
                </div>
              ))}
            </div>
            <button 
              onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'community' }))}
              className="w-full mt-6 py-2 border border-[#141414] text-[10px] font-black uppercase tracking-widest hover:bg-[#141414] hover:text-[#E4E3E0] transition-all"
            >
              View Global Ranks
            </button>
          </div>
        </div>
      </section>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white p-4 border-2 border-[#141414]">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
          <input 
            type="text" 
            placeholder="Search quests..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-medium"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={() => setFilter('all')}
            className={`flex-1 sm:flex-none px-6 py-2 font-bold uppercase text-xs tracking-widest border-2 border-[#141414] transition-colors ${filter === 'all' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-gray-100'}`}
          >
            All Quests
          </button>
          <button 
            onClick={() => setFilter('my')}
            className={`flex-1 sm:flex-none px-6 py-2 font-bold uppercase text-xs tracking-widest border-2 border-[#141414] transition-colors ${filter === 'my' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-gray-100'}`}
          >
            My Quests
          </button>
        </div>
      </div>

      {/* Featured Section (only on 'all' filter and no search) */}
      {filter === 'all' && !searchTerm && featuredQuests.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-500 fill-current" />
            <h3 className="text-xl font-black uppercase tracking-tighter">Featured Quests</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {featuredQuests.map(challenge => (
              <div key={`featured-${challenge.id}`} className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-yellow-400 to-orange-500 opacity-20 group-hover:opacity-40 transition-opacity blur-sm" />
                <ChallengeCard 
                  challenge={challenge} 
                  onClick={() => onSelectChallenge(challenge.id)} 
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-64 bg-white/50 animate-pulse border-2 border-[#141414]/10" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChallenges.map(challenge => (
            <div key={challenge.id}>
              <ChallengeCard 
                challenge={challenge} 
                onClick={() => onSelectChallenge(challenge.id)} 
              />
            </div>
          ))}
          {filteredChallenges.length === 0 && (
            <div className="col-span-full py-20 text-center border-2 border-dashed border-[#141414]/20 bg-white/50">
              <p className="font-black uppercase tracking-widest opacity-30 mb-4">No quests found in this arena</p>
              <button 
                onClick={() => window.dispatchEvent(new CustomEvent('navigate', { detail: 'create' }))}
                className="px-6 py-3 bg-[#141414] text-[#E4E3E0] font-black uppercase tracking-widest hover:bg-[#333] transition-colors"
              >
                Forge Your First Quest
              </button>
            </div>
          )}
        </div>
      )}
      {/* Modals */}
      <AnimatePresence>
        {isShopOpen && (
          <WarriorShop 
            userProfile={userProfile} 
            onClose={() => setIsShopOpen(false)} 
          />
        )}

        {showLoginBonus && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#141414]/90 backdrop-blur-md">
            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bg-white border-4 border-[#141414] p-8 max-w-sm w-full text-center shadow-[12px_12px_0px_0px_rgba(20,20,20,0.5)]"
            >
              <div className="w-20 h-20 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                <Gift className="w-10 h-10 text-[#141414]" />
              </div>
              <h2 className="text-3xl font-black uppercase tracking-tighter mb-2">Daily Tribute</h2>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-8">The Arena rewards your loyalty, Warrior.</p>
              
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-gray-50 p-4 border-2 border-[#141414]">
                  <p className="text-[8px] font-black uppercase tracking-widest opacity-50 mb-1">Gold</p>
                  <p className="text-xl font-black text-yellow-600">+25</p>
                </div>
                <div className="bg-gray-50 p-4 border-2 border-[#141414]">
                  <p className="text-[8px] font-black uppercase tracking-widest opacity-50 mb-1">XP</p>
                  <p className="text-xl font-black text-blue-600">+50</p>
                </div>
              </div>

              <button 
                onClick={handleClaimLoginBonus}
                disabled={claimingBonus}
                className="w-full py-4 bg-[#141414] text-[#E4E3E0] text-xs font-black uppercase tracking-widest hover:bg-yellow-500 hover:text-[#141414] transition-all disabled:opacity-50"
              >
                {claimingBonus ? 'Claiming...' : 'Accept Tribute'}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
