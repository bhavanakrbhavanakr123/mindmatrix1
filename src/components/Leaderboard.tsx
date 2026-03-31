import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';
import { Trophy, Medal, Star, Target, Shield, Footprints, Mountain, Dumbbell } from 'lucide-react';
import { motion } from 'motion/react';
import { WarriorClass } from '../types';

export default function Leaderboard() {
  const [topUsers, setTopUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'users'),
      orderBy('badgeCount', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      })) as UserProfile[];
      setTopUsers(users);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="bg-white border-4 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
      <div className="flex items-center gap-4 mb-8">
        <div className="bg-[#141414] text-[#E4E3E0] p-3">
          <Trophy className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-3xl font-black uppercase tracking-tighter">Hall of Fame</h2>
          <p className="text-xs font-bold uppercase tracking-widest opacity-50">Top warriors in the arena</p>
        </div>
      </div>

      <div className="space-y-4">
        {topUsers.map((user, index) => (
          <motion.div
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: index * 0.1 }}
            key={user.uid}
            className="flex items-center justify-between p-4 border-2 border-[#141414] bg-gray-50/50 hover:bg-white transition-colors"
          >
            <div className="flex items-center gap-4">
              <div className="w-8 h-8 flex items-center justify-center font-black text-xl italic">
                {index === 0 ? <Medal className="text-yellow-500 w-6 h-6" /> : 
                 index === 1 ? <Medal className="text-gray-400 w-6 h-6" /> : 
                 index === 2 ? <Medal className="text-amber-600 w-6 h-6" /> : 
                 `#${index + 1}`}
              </div>
              <img 
                src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                className="w-12 h-12 rounded-full border-2 border-[#141414]"
                alt={user.displayName}
              />
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-black uppercase tracking-tighter">{user.displayName}</p>
                  {user.warriorClass && user.warriorClass !== 'None' && (
                    <div className="bg-[#141414] text-[#E4E3E0] px-1.5 py-0.5 text-[8px] font-black uppercase tracking-widest flex items-center gap-1">
                      {user.warriorClass === 'Vanguard' && <Shield className="w-2 h-2" />}
                      {user.warriorClass === 'Strider' && <Footprints className="w-2 h-2" />}
                      {user.warriorClass === 'Zenith' && <Mountain className="w-2 h-2" />}
                      {user.warriorClass === 'Ironclad' && <Dumbbell className="w-2 h-2" />}
                      {user.warriorClass}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest opacity-50">
                  <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />
                  {user.badges?.length || 0} Badges Earned
                </div>
              </div>
            </div>
            
            <div className="text-right">
              <div className="flex items-center gap-2 text-[#141414]">
                <Target className="w-4 h-4" />
                <span className="font-black text-lg">{(user.badges?.length || 0) * 100} XP</span>
              </div>
            </div>
          </motion.div>
        ))}

        {topUsers.length === 0 && !loading && (
          <div className="text-center py-12 border-2 border-dashed border-[#141414]/10">
            <p className="text-xs font-bold uppercase tracking-widest opacity-30">The arena is empty. Start your quest!</p>
          </div>
        )}
      </div>
    </div>
  );
}
