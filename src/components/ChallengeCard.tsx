import React, { useState, useEffect } from 'react';
import { Challenge } from '../types';
import { Dumbbell, Users, Calendar, ArrowRight, Heart } from 'lucide-react';
import { format } from 'date-fns';
import { doc, setDoc, deleteDoc, onSnapshot, collection, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { cn } from '../lib/utils';

interface ChallengeCardProps {
  challenge: Challenge;
  onClick: () => void;
}

export default function ChallengeCard({ challenge, onClick }: ChallengeCardProps) {
  const [likes, setLikes] = useState<string[]>([]);
  const isLiked = auth.currentUser && likes.includes(auth.currentUser.uid);

  useEffect(() => {
    const likesRef = collection(db, 'challenges', challenge.id!, 'likes');
    const unsubscribe = onSnapshot(likesRef, (snap) => {
      setLikes(snap.docs.map(d => d.id));
    });
    return () => unsubscribe();
  }, [challenge.id]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!auth.currentUser) return;

    const likeRef = doc(db, 'challenges', challenge.id!, 'likes', auth.currentUser.uid);
    if (isLiked) {
      await deleteDoc(likeRef);
    } else {
      await setDoc(likeRef, {
        userUid: auth.currentUser.uid,
        timestamp: serverTimestamp()
      });
    }
  };

  const categoryIcons = {
    pushups: <Dumbbell className="w-5 h-5" />,
    running: <Dumbbell className="w-5 h-5" />,
    walking: <Dumbbell className="w-5 h-5" />,
    plank: <Dumbbell className="w-5 h-5" />,
    custom: <Dumbbell className="w-5 h-5" />,
  };

  return (
    <div 
      onClick={onClick}
      className="group bg-white border-2 border-[#141414] p-6 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] hover:shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] hover:-translate-x-1 hover:-translate-y-1 transition-all cursor-pointer flex flex-col h-full"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="bg-[#141414] text-[#E4E3E0] p-2">
          {categoryIcons[challenge.category as keyof typeof categoryIcons]}
        </div>
        <div className="flex items-center gap-4">
          {challenge.difficulty && (
            <div className={cn(
              "px-2 py-0.5 text-[8px] font-black uppercase tracking-widest border border-[#141414]",
              challenge.difficulty === 'Easy' && "bg-green-100 text-green-700 border-green-200",
              challenge.difficulty === 'Medium' && "bg-blue-100 text-blue-700 border-blue-200",
              challenge.difficulty === 'Hard' && "bg-orange-100 text-orange-700 border-orange-200",
              challenge.difficulty === 'Elite' && "bg-red-100 text-red-700 border-red-200"
            )}>
              {challenge.difficulty}
            </div>
          )}
          <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-tighter opacity-50">
            <Users className="w-3 h-3" />
            {challenge.participantCount || 0} Joined
          </div>
          <button 
            onClick={handleLike}
            className={cn(
              "flex items-center gap-1 transition-all",
              isLiked ? "text-red-500 scale-110" : "text-[#141414] opacity-30 hover:opacity-100"
            )}
          >
            <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
            <span className="text-[10px] font-black">{likes.length}</span>
          </button>
        </div>
      </div>

      <h3 className="text-xl font-black uppercase tracking-tighter mb-2 group-hover:text-blue-600 transition-colors">
        {challenge.title}
      </h3>
      
      <p className="text-sm opacity-70 mb-6 line-clamp-2 flex-grow">
        {challenge.description}
      </p>

      <div className="space-y-3 pt-4 border-t-2 border-[#141414]/5">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest">
          <span className="opacity-50">Goal</span>
          <span>{challenge.goalValue} {challenge.unit}</span>
        </div>
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest">
          <span className="opacity-50">Duration</span>
          <span>{challenge.durationDays} Days</span>
        </div>
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest">
          <span className="opacity-50">Starts</span>
          <span className="flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {format(new Date(challenge.startDate), 'MMM d')}
          </span>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-end gap-2 text-xs font-black uppercase tracking-widest group-hover:gap-4 transition-all">
        View Quest
        <ArrowRight className="w-4 h-4" />
      </div>
    </div>
  );
}
