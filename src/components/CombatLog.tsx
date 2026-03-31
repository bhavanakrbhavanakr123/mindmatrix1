import React, { useState, useEffect } from 'react';
import { collectionGroup, query, orderBy, limit, onSnapshot, collection, getDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { ProgressLog, Challenge, UserProfile } from '../types';
import { Activity, Zap, TrendingUp, Clock, Swords, Shield, Target } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { motion } from 'motion/react';

export default function CombatLog() {
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collectionGroup(db, 'logs'),
      orderBy('timestamp', 'desc'),
      limit(15)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const activityData = await Promise.all(snapshot.docs.map(async (logDoc) => {
        const log = logDoc.data() as ProgressLog;
        const challengeSnap = await getDoc(doc(db, 'challenges', log.challengeId));
        const challenge = challengeSnap.exists() ? challengeSnap.data() as Challenge : null;
        const userSnap = await getDoc(doc(db, 'users', log.userUid));
        const user = userSnap.exists() ? userSnap.data() as UserProfile : null;

        return {
          id: logDoc.id,
          ...log,
          challenge,
          user
        };
      }));

      setActivities(activityData.filter(a => a.challenge && a.user));
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="bg-[#141414] text-[#E4E3E0] border-4 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,0.2)]">
      <div className="flex items-center gap-4 mb-8">
        <div className="bg-white text-[#141414] p-3">
          <Swords className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-3xl font-black uppercase tracking-tighter">Combat Log</h2>
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-50">Real-time arena events</p>
        </div>
      </div>

      <div className="space-y-4">
        {activities.map((activity, index) => (
          <motion.div
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: index * 0.05 }}
            key={activity.id}
            className="flex gap-4 p-3 border border-white/10 bg-white/5 hover:bg-white/10 transition-colors group relative overflow-hidden"
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-yellow-500" />
            <img 
              src={activity.user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${activity.userUid}`} 
              className="w-10 h-10 rounded-none border border-white/20 shrink-0"
              alt={activity.user?.displayName}
            />
            <div className="flex-grow">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-tighter text-yellow-500">{activity.user?.displayName}</span>
                <span className="text-[8px] opacity-30 uppercase tracking-widest flex items-center gap-1">
                  <Clock className="w-2 h-2" />
                  {activity.timestamp?.toDate ? formatDistanceToNow(activity.timestamp.toDate()) : 'just now'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-[10px] font-black uppercase tracking-widest text-green-400">
                  +{activity.value} {activity.challenge?.unit}
                </div>
                <p className="text-[10px] font-medium opacity-70">
                  STRIKE IN <span className="font-black text-white">{activity.challenge?.title}</span>
                </p>
              </div>
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
              <Target className="w-4 h-4 text-yellow-500" />
            </div>
          </motion.div>
        ))}

        {activities.length === 0 && !loading && (
          <div className="text-center py-12 border border-dashed border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-30">The arena is silent. Await the first strike.</p>
          </div>
        )}
      </div>
    </div>
  );
}
