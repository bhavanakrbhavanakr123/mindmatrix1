import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy, collectionGroup, getDoc, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Challenge, UserProfile, Participant, WarriorClass } from '../types';
import { Trophy, Calendar, Dumbbell, Award, ArrowLeft, Settings, LogOut, Target, Flame, CheckCircle2, Shield, Footprints, Mountain, Coins } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import ChallengeCard from './ChallengeCard';
import { WARRIOR_CLASSES } from '../constants';

interface ProfileProps {
  userProfile: UserProfile | null;
  onBack: () => void;
  onSelectChallenge: (id: string) => void;
}

export default function Profile({ userProfile, onBack, onSelectChallenge }: ProfileProps) {
  const [myChallenges, setMyChallenges] = useState<Challenge[]>([]);
  const [joinedChallenges, setJoinedChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditingClass, setIsEditingClass] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    // Quests Created
    const qCreated = query(
      collection(db, 'challenges'),
      where('creatorUid', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubCreated = onSnapshot(qCreated, (snapshot) => {
      const challengesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Challenge[];
      setMyChallenges(challengesData);
    });

    // Quests Joined
    const qJoined = query(
      collectionGroup(db, 'participants'),
      where('userUid', '==', auth.currentUser.uid)
    );

    const unsubJoined = onSnapshot(qJoined, async (snapshot) => {
      const challengeIds = snapshot.docs.map(doc => doc.data().challengeId);
      const challengesData = await Promise.all(challengeIds.map(async (id) => {
        const challengeDoc = await getDoc(doc(db, 'challenges', id));
        return { id: challengeDoc.id, ...challengeDoc.data() } as Challenge;
      }));
      setJoinedChallenges(challengesData.filter(c => c.creatorUid !== auth.currentUser?.uid));
      setLoading(false);
    });

    return () => {
      unsubCreated();
      unsubJoined();
    };
  }, []);

  if (!userProfile) return null;

  const totalQuests = myChallenges.length + joinedChallenges.length;

  const getWarriorTitle = (level: number) => {
    if (level >= 51) return 'Legend';
    if (level >= 21) return 'Elite';
    if (level >= 11) return 'Veteran';
    if (level >= 6) return 'Warrior';
    return 'Novice';
  };

  const warriorTitle = getWarriorTitle(userProfile.level || 1);

  const handleSelectClass = async (className: WarriorClass) => {
    if (!auth.currentUser) return;
    const userRef = doc(db, 'users', auth.currentUser.uid);
    try {
      await updateDoc(userRef, { warriorClass: className });
      setIsEditingClass(false);
    } catch (error) {
      console.error('Failed to update class:', error);
    }
  };

  return (
    <div className="space-y-8">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 font-bold uppercase text-xs tracking-widest hover:opacity-70 transition-opacity"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Arena
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] text-center">
            <div className="relative inline-block mb-6">
              <img 
                src={userProfile.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userProfile.uid}`} 
                className="w-32 h-32 border-4 border-[#141414] rounded-full mx-auto"
                alt="Profile"
              />
              <div className="absolute bottom-0 right-0 bg-[#141414] text-[#E4E3E0] p-2 rounded-full border-2 border-white">
                <Settings className="w-4 h-4" />
              </div>
            </div>
            <div className="flex flex-col items-center gap-2 mb-4">
              <h2 className="text-3xl font-black uppercase tracking-tighter">{userProfile.displayName}</h2>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest bg-yellow-500 text-[#141414] px-2 py-0.5">
                  {warriorTitle}
                </span>
                {userProfile.bountyStreak && userProfile.bountyStreak > 0 && (
                  <span className="text-[10px] font-black uppercase tracking-widest bg-orange-600 text-white px-2 py-0.5 flex items-center gap-1">
                    <Flame className="w-3 h-3" /> {userProfile.bountyStreak} Day Streak
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 mb-2">
              {userProfile.warriorClass && userProfile.warriorClass !== 'None' ? (
                <div className="bg-[#141414] text-[#E4E3E0] px-3 py-1 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                  {(() => {
                    const WClass = WARRIOR_CLASSES.find(c => c.name === userProfile.warriorClass);
                    const Icon = WClass?.icon || Shield;
                    return <Icon className="w-3 h-3" />;
                  })()}
                  {userProfile.warriorClass}
                  <button 
                    onClick={() => setIsEditingClass(true)}
                    className="ml-2 opacity-50 hover:opacity-100"
                  >
                    <Settings className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setIsEditingClass(true)}
                  className="bg-yellow-500 text-[#141414] px-4 py-2 text-[10px] font-black uppercase tracking-widest hover:bg-[#141414] hover:text-[#E4E3E0] transition-all shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]"
                >
                  Choose Your Archetype
                </button>
              )}
            </div>
            
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className="flex items-center gap-1 bg-yellow-50 px-3 py-1 border border-yellow-200 rounded-full">
                <Coins className="w-3 h-3 text-yellow-600" />
                <span className="text-[10px] font-black uppercase tracking-widest text-yellow-700">{userProfile.gold || 0} Gold</span>
              </div>
            </div>
            
            <p className="text-xs font-mono opacity-50 mb-6">{userProfile.email}</p>
            
            <div className="grid grid-cols-2 gap-4 pt-6 border-t-2 border-[#141414]/5">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-50 mb-1">Total Quests</p>
                <p className="text-2xl font-black">{totalQuests}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-widest opacity-50 mb-1">Badges Earned</p>
                <p className="text-2xl font-black">{userProfile.badgeCount || 0}</p>
              </div>
            </div>

            {/* XP Bar */}
            <div className="mt-6 pt-6 border-t-2 border-[#141414]/5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-50">Level {userProfile.level || 1}</span>
                <span className="text-[10px] font-black uppercase tracking-widest opacity-50">{userProfile.xp || 0} / {(userProfile.level || 1) * 1000} XP</span>
              </div>
              <div className="h-3 bg-gray-100 border-2 border-[#141414] relative overflow-hidden">
                <div 
                  className="absolute inset-0 bg-yellow-500" 
                  style={{ width: `${Math.min(100, ((userProfile.xp || 0) / ((userProfile.level || 1) * 1000)) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Stats Summary */}
          <div className="bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
            <h3 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
              <Flame className="w-6 h-6" />
              Warrior Stats
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest opacity-50">Total XP</span>
                <span className="font-black text-yellow-600">{userProfile.xp || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest opacity-50">Arena Rank</span>
                <span className="font-black">Level {userProfile.level || 1}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest opacity-50">Quests Created</span>
                <span className="font-black">{myChallenges.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest opacity-50">Active Quests</span>
                <span className="font-black">{joinedChallenges.length}</span>
              </div>
            </div>
          </div>

          {/* Badges Section */}
          <div className="bg-[#141414] text-[#E4E3E0] p-8 border-2 border-[#141414] shadow-[8px_8px_0px_0px_rgba(20,20,20,0.2)]">
            <h3 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
              <Award className="w-6 h-6" />
              Hall of Fame
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {userProfile.badges && userProfile.badges.length > 0 ? (
                userProfile.badges.map((badge, i) => (
                  <div key={i} className="aspect-square bg-white/10 border border-white/20 flex items-center justify-center group relative cursor-help">
                    <Trophy className="w-8 h-8 text-yellow-500" />
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-white text-[#141414] text-[8px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                      {badge}
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-3 py-8 text-center border border-dashed border-white/20">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-30">No badges yet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* My Challenges & Joined Challenges */}
        <div className="lg:col-span-2 space-y-12">
          {/* Active Quests */}
          <div className="space-y-6">
            <h3 className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
              <Target className="w-6 h-6" />
              Active Quests
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {joinedChallenges.map(challenge => (
                <div key={challenge.id}>
                  <ChallengeCard 
                    challenge={challenge} 
                    onClick={() => onSelectChallenge(challenge.id)} 
                  />
                </div>
              ))}
              {joinedChallenges.length === 0 && !loading && (
                <div className="col-span-full py-12 text-center border-2 border-dashed border-[#141414]/10 bg-white/50">
                  <p className="text-xs font-bold uppercase tracking-widest opacity-30">No active quests. Join one in the arena!</p>
                </div>
              )}
            </div>
          </div>

          {/* Created Quests */}
          <div className="space-y-6">
            <h3 className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
              <Dumbbell className="w-6 h-6" />
              Forged Quests
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {myChallenges.map(challenge => (
                <div key={challenge.id}>
                  <ChallengeCard 
                    challenge={challenge} 
                    onClick={() => onSelectChallenge(challenge.id)} 
                  />
                </div>
              ))}
              {myChallenges.length === 0 && !loading && (
                <div className="col-span-full py-12 text-center border-2 border-dashed border-[#141414]/10 bg-white/50">
                  <p className="text-xs font-bold uppercase tracking-widest opacity-30">You haven't forged any quests yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* Class Selection Modal */}
      <AnimatePresence>
        {isEditingClass && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/90 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white border-4 border-[#141414] p-8 max-w-2xl w-full shadow-[12px_12px_0px_0px_rgba(20,20,20,0.5)]"
            >
              <h2 className="text-3xl font-black uppercase tracking-tighter mb-2 text-center">Choose Your Path</h2>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-8 text-center">Select an archetype to unlock specialized bonuses.</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                {WARRIOR_CLASSES.map((wClass) => (
                  <button
                    key={wClass.name}
                    onClick={() => handleSelectClass(wClass.name)}
                    className={`p-6 border-2 border-[#141414] text-left transition-all hover:shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] group ${userProfile.warriorClass === wClass.name ? 'bg-yellow-50 border-yellow-500' : 'bg-white'}`}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`p-2 bg-[#141414] text-[#E4E3E0] group-hover:bg-yellow-500 group-hover:text-[#141414] transition-colors`}>
                        <wClass.icon className="w-6 h-6" />
                      </div>
                      <h3 className="text-xl font-black uppercase tracking-tight">{wClass.name}</h3>
                    </div>
                    <p className="text-[10px] font-medium leading-relaxed opacity-70">{wClass.description}</p>
                  </button>
                ))}
              </div>

              <button 
                onClick={() => setIsEditingClass(false)}
                className="w-full py-4 bg-[#141414] text-[#E4E3E0] text-xs font-black uppercase tracking-widest hover:bg-red-600 transition-all"
              >
                Cancel
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
