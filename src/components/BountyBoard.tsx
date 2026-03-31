import React, { useState, useEffect, useMemo } from 'react';
import { Target, CheckCircle2, Zap, Trophy, RotateCcw, Star, Flame, Coffee, Moon, Sun, Dumbbell, Heart, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from '../firebase';
import { doc, updateDoc, arrayUnion, increment, getDoc, arrayRemove } from 'firebase/firestore';

type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Elite';

interface Bounty {
  id: string;
  title: string;
  description: string;
  xp: number;
  icon: any;
  difficulty: Difficulty;
}

const BOUNTIES: Bounty[] = [
  { id: 'b1', title: 'Morning Ritual', description: 'Complete 20 pushups before 10 AM.', xp: 50, icon: Sun, difficulty: 'Easy' },
  { id: 'b2', title: 'Hydration Hero', description: 'Drink 3 liters of water today.', xp: 30, icon: Target, difficulty: 'Easy' },
  { id: 'b3', title: 'Step Master', description: 'Reach 10,000 steps.', xp: 100, icon: Zap, difficulty: 'Medium' },
  { id: 'b4', title: 'Zen Moment', description: '10 minutes of meditation.', xp: 40, icon: Moon, difficulty: 'Easy' },
  { id: 'b5', title: 'Plank Power', description: 'Hold a 2-minute plank.', xp: 60, icon: Dumbbell, difficulty: 'Medium' },
  { id: 'b6', title: 'Early Bird', description: 'Wake up before 6 AM.', xp: 50, icon: Coffee, difficulty: 'Medium' },
  { id: 'b7', title: 'Sugar Free', description: 'No processed sugar for 24h.', xp: 120, icon: Star, difficulty: 'Hard' },
  { id: 'b8', title: 'Cold Plunge', description: 'Take a 2-minute cold shower.', xp: 80, icon: Flame, difficulty: 'Medium' },
  { id: 'b9', title: 'Iron lungs', description: 'Run 5km without stopping.', xp: 200, icon: Heart, difficulty: 'Elite' },
  { id: 'b10', title: 'Deep Work', description: '4 hours of focused work.', xp: 100, icon: Target, difficulty: 'Medium' },
  { id: 'b11', title: 'Digital Detox', description: 'No social media for 12h.', xp: 150, icon: Moon, difficulty: 'Hard' },
  { id: 'b12', title: 'Heavy Lifter', description: 'Hit a new PR in any lift.', xp: 250, icon: Dumbbell, difficulty: 'Elite' },
  { id: 'b13', title: 'Titan Strength', description: 'Complete 100 pushups in one day.', xp: 300, icon: Zap, difficulty: 'Elite' },
  { id: 'b14', title: 'Mind Palace', description: 'Read 50 pages of a book.', xp: 80, icon: Target, difficulty: 'Medium' },
];

const LEGENDARY_BOUNTIES: Bounty[] = [
  { id: 'lb1', title: 'Arena Champion', description: 'Win a challenge or complete 500 reps of any exercise.', xp: 500, icon: Trophy, difficulty: 'Elite' },
  { id: 'lb2', title: 'Unstoppable', description: 'Complete 20,000 steps in a single day.', xp: 450, icon: Zap, difficulty: 'Elite' },
  { id: 'lb3', title: 'Zen Master', description: '1 hour of meditation or deep focus.', xp: 400, icon: Moon, difficulty: 'Elite' },
];

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  'Easy': 'bg-green-100 text-green-800 border-green-200',
  'Medium': 'bg-blue-100 text-blue-800 border-blue-200',
  'Hard': 'bg-orange-100 text-orange-800 border-orange-200',
  'Elite': 'bg-purple-100 text-purple-800 border-purple-200',
};

export default function BountyBoard() {
  const [dailyBounties, setDailyBounties] = useState<Bounty[]>([]);
  const [legendaryBounty, setLegendaryBounty] = useState<Bounty | null>(null);
  const [completedBounties, setCompletedBounties] = useState<string[]>([]);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [rerolling, setRerolling] = useState(false);
  const [timeLeft, setTimeLeft] = useState('');
  const [masteryClaimed, setMasteryClaimed] = useState(false);
  const [bountyStreak, setBountyStreak] = useState(0);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setUTCHours(24, 0, 0, 0);
      const diff = tomorrow.getTime() - now.getTime();
      
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setTimeLeft(`${hours}h ${minutes}m`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const seed = today.split('-').reduce((acc, val) => acc + parseInt(val), 0);
    
    const selected = [...BOUNTIES]
      .sort((a, b) => {
        const hashA = (seed + a.id.charCodeAt(1)) % 100;
        const hashB = (seed + b.id.charCodeAt(1)) % 100;
        return hashA - hashB;
      })
      .slice(0, 3);
    
    setDailyBounties(selected);

    const legSeed = (seed * 7) % LEGENDARY_BOUNTIES.length;
    setLegendaryBounty(LEGENDARY_BOUNTIES[legSeed]);

    const fetchUserData = async () => {
      if (!auth.currentUser) return;
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        const completed = (data.completedBounties || [])
          .filter((s: string) => s.startsWith(today))
          .map((s: string) => s.split(':')[1]);
        setCompletedBounties(completed);
        setMasteryClaimed(data.masteryClaimedDate === today);
        setBountyStreak(data.bountyStreak || 0);

        // Reset daily rerolls if it's a new day
        if (data.lastRerollDate !== today) {
          await updateDoc(userRef, {
            dailyRerolls: 0,
            lastRerollDate: today
          });
        }
      }
    };
    fetchUserData();
  }, [today]);

  const handleClaim = async (bounty: Bounty) => {
    if (!auth.currentUser || completedBounties.includes(bounty.id)) return;
    
    setClaiming(bounty.id);
    const userRef = doc(db, 'users', auth.currentUser.uid);

    try {
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) return;
      
      const userData = userSnap.data();
      const perks = userData.unlockedPerks || [];
      
      // Warrior Class Bonus
      let classBonus = 0;
      if (userData.warriorClass === 'Vanguard' && bounty.difficulty === 'Easy') classBonus = Math.round(bounty.xp * 0.1);
      if (userData.warriorClass === 'Strider' && bounty.difficulty === 'Medium') classBonus = Math.round(bounty.xp * 0.1);
      if (userData.warriorClass === 'Zenith' && bounty.difficulty === 'Hard') classBonus = Math.round(bounty.xp * 0.1);
      if (userData.warriorClass === 'Ironclad' && bounty.difficulty === 'Elite') classBonus = Math.round(bounty.xp * 0.1);

      // Combo Bonus: If you complete 2 in a row, you get a small XP boost
      const comboBonus = completedBounties.length >= 1 ? 20 : 0;
      
      let totalXpGain = bounty.xp + comboBonus + classBonus;
      
      // Perk: XP Boost
      if (perks.includes('xp_boost_1')) {
        totalXpGain = Math.round(totalXpGain * 1.05);
      }

      let goldGain = Math.round(totalXpGain * 0.1);
      
      // Perk: Gold Boost
      if (perks.includes('gold_boost_1')) {
        goldGain = Math.round(goldGain * 1.05);
      }
      
      const currentXp = (userData.xp || 0) + totalXpGain;
      const currentGold = (userData.gold || 0) + goldGain;
      const currentLevel = userData.level || 1;
      const xpToNextLevel = currentLevel * 1000;
      
      let newLevel = currentLevel;
      let newXp = currentXp;
      
      if (newXp >= xpToNextLevel) {
        newLevel += 1;
        newXp -= xpToNextLevel;
        window.dispatchEvent(new CustomEvent('level-up', { detail: { level: newLevel } }));
      }

      await updateDoc(userRef, {
        completedBounties: arrayUnion(`${today}:${bounty.id}`),
        xp: newXp,
        level: newLevel,
        gold: currentGold
      });
      setCompletedBounties(prev => [...prev, bounty.id]);
      
      if (comboBonus > 0) {
        // Log combo bonus
        console.log(`Combo Strike! +${comboBonus} XP Bonus`);
      }
    } catch (error) {
      console.error('Failed to claim bounty:', error);
    } finally {
      setClaiming(null);
    }
  };

  const handleReroll = async () => {
    if (!auth.currentUser || rerolling) return;
    
    const userRef = doc(db, 'users', auth.currentUser.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return;
    
    const userData = userSnap.data();
    const perks = userData.unlockedPerks || [];
    const rerollCount = userData.dailyRerolls || 0;
    
    let rerollCost = rerollCount > 0 ? 10 : 0;
    
    // Perk: Reroll Discount
    if (rerollCost > 0 && perks.includes('reroll_discount')) {
      rerollCost = 5;
    }
    
    if (rerollCost > 0 && (userData.gold || 0) < rerollCost) {
      alert(`Not enough Gold to reroll! Cost: ${rerollCost} Gold`);
      return;
    }

    setRerolling(true);
    
    try {
      const available = BOUNTIES.filter(b => !dailyBounties.find(db => db.id === b.id));
      const newBounty = available[Math.floor(Math.random() * available.length)];
      
      await updateDoc(userRef, {
        dailyRerolls: increment(1),
        gold: increment(-rerollCost)
      });

      setDailyBounties(prev => [newBounty, ...prev.slice(1)]);
    } catch (error) {
      console.error('Failed to reroll:', error);
    } finally {
      setTimeout(() => setRerolling(false), 500);
    }
  };

  const claimMastery = async () => {
    if (!auth.currentUser || completedBounties.length < 3 || masteryClaimed) return;
    
    const userRef = doc(db, 'users', auth.currentUser.uid);
    const bonusXp = 250;

    try {
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) return;
      
      const userData = userSnap.data();
      const perks = userData.unlockedPerks || [];
      
      // Streak Logic
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      
      let newBountyStreak = 1;
      if (userData.lastMasteryDate === yesterdayStr) {
        newBountyStreak = (userData.bountyStreak || 0) + 1;
      }
      
      // Streak Multiplier: +10 XP per day of streak
      const streakBonus = newBountyStreak * 10;
      let totalBonus = bonusXp + streakBonus;
      
      // Perk: Mastery Boost
      if (perks.includes('mastery_boost')) {
        totalBonus += 50;
      }
      
      let newXp = (userData.xp || 0) + totalBonus;
      let newLevel = userData.level || 1;
      const xpToNextLevel = newLevel * 1000;

      if (newXp >= xpToNextLevel) {
        newLevel += 1;
        newXp -= xpToNextLevel;
        window.dispatchEvent(new CustomEvent('level-up', { detail: { level: newLevel } }));
      }

      await updateDoc(userRef, {
        xp: newXp,
        level: newLevel,
        masteryClaimedDate: today,
        lastMasteryDate: today,
        bountyStreak: newBountyStreak,
        badgeCount: increment(1),
        badges: arrayUnion(`Mastery: ${today}`)
      });
      setMasteryClaimed(true);
      setBountyStreak(newBountyStreak);
    } catch (error) {
      console.error('Failed to claim mastery:', error);
    }
  };

  return (
    <div className="bg-white border-4 border-[#141414] p-6 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-[#141414] text-[#E4E3E0] p-2">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black uppercase tracking-tighter">Daily Bounties</h3>
            <div className="flex items-center gap-2">
              {bountyStreak > 0 && (
                <div className="flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-orange-600">
                  <Flame className="w-2 h-2 fill-orange-600" /> {bountyStreak} Day Mastery Streak
                </div>
              )}
              {completedBounties.length > 0 && (
                <div className="flex items-center gap-1 text-[8px] font-black uppercase tracking-widest text-blue-600">
                  <Zap className="w-2 h-2 fill-blue-600" /> Combo x{completedBounties.length}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="text-[10px] font-bold uppercase tracking-widest opacity-50 flex items-center gap-2">
          <RotateCcw className="w-3 h-3" /> Resets in {timeLeft}
        </div>
      </div>

      {/* Mastery Progress */}
      <div className="mb-6 p-4 bg-[#141414] text-[#E4E3E0] border-2 border-[#141414]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-black uppercase tracking-widest">Daily Mastery</span>
          <span className="text-[10px] font-black uppercase tracking-widest">{completedBounties.length} / 3</span>
        </div>
        <div className="h-2 bg-white/10 border border-white/20 relative overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${Math.min((completedBounties.length / 3) * 100, 100)}%` }}
            className="absolute inset-0 bg-yellow-500"
          />
        </div>
        {completedBounties.length >= 3 && !masteryClaimed && (
          <button 
            onClick={claimMastery}
            className="w-full mt-3 bg-yellow-500 text-[#141414] py-2 text-[10px] font-black uppercase tracking-widest hover:bg-yellow-400 transition-colors"
          >
            Claim Mastery Bonus (+250 XP)
          </button>
        )}
        {masteryClaimed && (
          <div className="mt-3 text-center text-yellow-500 text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2">
            <Star className="w-3 h-3 fill-yellow-500" /> Mastery Achieved!
          </div>
        )}
      </div>

      <div className="space-y-3">
        {dailyBounties.map((bounty) => {
          const isCompleted = completedBounties.includes(bounty.id);
          return (
            <div 
              key={bounty.id}
              className={`p-4 border-2 border-[#141414] transition-all ${isCompleted ? 'bg-gray-100 opacity-60' : 'bg-white hover:translate-x-1'}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 border border-[#141414] ${isCompleted ? 'bg-gray-200' : 'bg-white'}`}>
                    <bounty.icon className={`w-5 h-5 ${isCompleted ? 'text-gray-400' : 'text-[#141414]'}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <h4 className="font-black uppercase tracking-tighter text-sm">{bounty.title}</h4>
                      <span className={`text-[8px] px-1.5 py-0.5 border font-black uppercase ${DIFFICULTY_COLORS[bounty.difficulty]}`}>
                        {bounty.difficulty}
                      </span>
                    </div>
                    <p className="text-[10px] opacity-70">{bounty.description}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleClaim(bounty)}
                  disabled={isCompleted || claiming === bounty.id}
                  className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest border-2 border-[#141414] transition-all ${
                    isCompleted 
                      ? 'bg-green-500 text-white border-green-500' 
                      : 'bg-white hover:bg-[#141414] hover:text-[#E4E3E0]'
                  }`}
                >
                  {isCompleted ? (
                    <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Claimed</span>
                  ) : claiming === bounty.id ? (
                    'Claiming...'
                  ) : (
                    `+${bounty.xp} XP`
                  )}
                </button>
              </div>
            </div>
          );
        })}

        {/* Legendary Bounty Slot */}
        {legendaryBounty && (
          <div className={`mt-6 p-4 border-2 border-dashed border-[#141414] relative overflow-hidden ${completedBounties.length < 3 ? 'opacity-40 grayscale' : 'bg-purple-50'}`}>
            {completedBounties.length < 3 && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
                <div className="flex flex-col items-center gap-1">
                  <Shield className="w-6 h-6 text-[#141414]" />
                  <span className="text-[8px] font-black uppercase tracking-widest">Locked: Achieve Mastery</span>
                </div>
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-600 text-white border border-[#141414]">
                  <legendaryBounty.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <h4 className="font-black uppercase tracking-tighter text-sm text-purple-900">Legendary: {legendaryBounty.title}</h4>
                    <span className="text-[8px] px-1.5 py-0.5 bg-purple-200 text-purple-900 border border-purple-300 font-black uppercase">Legendary</span>
                  </div>
                  <p className="text-[10px] opacity-70 text-purple-800">{legendaryBounty.description}</p>
                </div>
              </div>
              <button
                onClick={() => handleClaim(legendaryBounty)}
                disabled={completedBounties.length < 3 || completedBounties.includes(legendaryBounty.id) || claiming === legendaryBounty.id}
                className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest border-2 border-[#141414] transition-all ${
                  completedBounties.includes(legendaryBounty.id)
                    ? 'bg-green-500 text-white border-green-500'
                    : 'bg-purple-600 text-white hover:bg-purple-700'
                }`}
              >
                {completedBounties.includes(legendaryBounty.id) ? (
                  <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Claimed</span>
                ) : claiming === legendaryBounty.id ? (
                  'Claiming...'
                ) : (
                  `+${legendaryBounty.xp} XP`
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      <button 
        onClick={handleReroll}
        disabled={rerolling || completedBounties.length > 0}
        className="w-full mt-4 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity disabled:opacity-20"
      >
        <RotateCcw className={`w-3 h-3 ${rerolling ? 'animate-spin' : ''}`} />
        Reroll Bounties
      </button>
    </div>
  );
}
