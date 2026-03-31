import { useState, useEffect } from 'react';
import { doc, getDoc, collection, query, where, onSnapshot, orderBy, setDoc, serverTimestamp, updateDoc, increment, addDoc, arrayUnion, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Challenge, Participant, ProgressLog } from '../types';
import { ArrowLeft, Users, Calendar, CheckCircle2, Plus, TrendingUp, Trophy, History, Medal, Heart } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import Comments from './Comments';

interface ChallengeDetailsProps {
  challengeId: string;
  onBack: () => void;
}

export default function ChallengeDetails({ challengeId, onBack }: ChallengeDetailsProps) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [logs, setLogs] = useState<ProgressLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [logValue, setLogValue] = useState<number>(0);
  const [isJoining, setIsJoining] = useState(false);
  const [logLikes, setLogLikes] = useState<Record<string, string[]>>({});

  useEffect(() => {
    const fetchChallenge = async () => {
      const docRef = doc(db, 'challenges', challengeId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setChallenge({ id: docSnap.id, ...docSnap.data() } as Challenge);
      }
      setLoading(false);
    };
    fetchChallenge();
  }, [challengeId]);

  useEffect(() => {
    if (!auth.currentUser) return;

    const participantRef = doc(db, 'challenges', challengeId, 'participants', auth.currentUser.uid);
    const unsubscribe = onSnapshot(participantRef, (doc) => {
      if (doc.exists()) {
        setParticipant(doc.data() as Participant);
      } else {
        setParticipant(null);
      }
    });

    return () => unsubscribe();
  }, [challengeId]);

  useEffect(() => {
    const q = query(
      collection(db, 'challenges', challengeId, 'participants'),
      orderBy('currentProgress', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const participantsData = snapshot.docs.map(doc => doc.data() as Participant);
      setParticipants(participantsData);
    });

    return () => unsubscribe();
  }, [challengeId]);

  useEffect(() => {
    const q = query(
      collection(db, 'challenges', challengeId, 'logs'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ProgressLog[];
      setLogs(logsData);

      // Listen for likes for each log
      logsData.forEach(log => {
        if (log.id) {
          const likesRef = collection(db, 'challenges', challengeId, 'logs', log.id, 'likes');
          onSnapshot(likesRef, (snap) => {
            setLogLikes(prev => ({
              ...prev,
              [log.id!]: snap.docs.map(d => d.id)
            }));
          });
        }
      });
    });

    return () => unsubscribe();
  }, [challengeId]);

  const handleJoin = async () => {
    if (!auth.currentUser || !challenge) return;
    setIsJoining(true);
    try {
      const participantRef = doc(db, 'challenges', challengeId, 'participants', auth.currentUser.uid);
      await setDoc(participantRef, {
        challengeId,
        userUid: auth.currentUser.uid,
        displayName: auth.currentUser.displayName,
        photoURL: auth.currentUser.photoURL,
        joinedAt: new Date().toISOString(),
        currentProgress: 0,
        isCompleted: false
      });

      await updateDoc(doc(db, 'challenges', challengeId), {
        participantCount: increment(1)
      });
    } catch (error) {
      console.error('Error joining challenge:', error);
    } finally {
      setIsJoining(false);
    }
  };

  const handleLogProgress = async () => {
    if (!auth.currentUser || !challenge || logValue <= 0) return;
    
    try {
      const today = new Date().toISOString().split('T')[0];
      const logRef = collection(db, 'challenges', challengeId, 'logs');
      
      await addDoc(logRef, {
        challengeId,
        userUid: auth.currentUser.uid,
        date: today,
        value: logValue,
        timestamp: serverTimestamp()
      });

      const participantRef = doc(db, 'challenges', challengeId, 'participants', auth.currentUser.uid);
      const newProgress = (participant?.currentProgress || 0) + logValue;
      const isNewlyCompleted = !participant?.isCompleted && newProgress >= challenge.goalValue;
      
      await updateDoc(participantRef, {
        currentProgress: increment(logValue),
        isCompleted: newProgress >= challenge.goalValue
      });

      if (isNewlyCompleted) {
        // Award badge
        const userRef = doc(db, 'users', auth.currentUser.uid);
        await updateDoc(userRef, {
          badges: arrayUnion(`${challenge.title} Conqueror`),
          badgeCount: increment(1)
        });
      }

      setLogValue(0);
    } catch (error) {
      console.error('Error logging progress:', error);
    }
  };

  const handleLikeLog = async (logId: string) => {
    if (!auth.currentUser) return;
    const likeRef = doc(db, 'challenges', challengeId, 'logs', logId, 'likes', auth.currentUser.uid);
    const likes = logLikes[logId] || [];
    
    if (likes.includes(auth.currentUser.uid)) {
      await deleteDoc(likeRef);
    } else {
      await setDoc(likeRef, {
        userUid: auth.currentUser.uid,
        timestamp: serverTimestamp()
      });
    }
  };

  if (loading) return null;
  if (!challenge) return <div>Quest not found</div>;

  const daysLeft = differenceInDays(new Date(challenge.startDate).getTime() + (challenge.durationDays * 24 * 60 * 60 * 1000), new Date());
  const progressPercent = participant ? Math.min(100, (participant.currentProgress / challenge.goalValue) * 100) : 0;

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
        {/* Left Column: Info */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-4xl font-black uppercase tracking-tighter mb-2">{challenge.title}</h2>
                <div className="flex flex-wrap gap-4 text-xs font-bold uppercase tracking-widest opacity-50">
                  <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {challenge.participantCount} Warriors</span>
                  <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {challenge.durationDays} Days</span>
                  <span className="flex items-center gap-1"><Trophy className="w-4 h-4" /> {challenge.goalValue} {challenge.unit}</span>
                </div>
              </div>
              {!participant && (
                <button 
                  onClick={handleJoin}
                  disabled={isJoining}
                  className="bg-[#141414] text-[#E4E3E0] px-8 py-4 font-black uppercase tracking-widest hover:bg-[#333] transition-colors disabled:opacity-50"
                >
                  {isJoining ? 'Joining...' : 'Join Quest'}
                </button>
              )}
            </div>

            <p className="text-lg opacity-70 leading-relaxed mb-8">
              {challenge.description}
            </p>

            {participant && (
              <div className="space-y-6 pt-8 border-t-2 border-[#141414]/5">
                <div className="flex justify-between items-end">
                  <h3 className="font-black uppercase tracking-tighter text-2xl">Your Progress</h3>
                  <p className="font-black text-xl">{participant.currentProgress} / {challenge.goalValue} {challenge.unit}</p>
                </div>
                <div className="h-6 bg-gray-100 border-2 border-[#141414] overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercent}%` }}
                    className="h-full bg-[#141414]"
                  />
                </div>
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest opacity-50">
                  <span>Started {format(new Date(participant.joinedAt), 'MMM d')}</span>
                  <span>{daysLeft > 0 ? `${daysLeft} Days Remaining` : 'Quest Ended'}</span>
                </div>
              </div>
            )}
          </div>

          {/* Log Progress Section */}
          {participant && (
            <div className="bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
              <h3 className="text-2xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
                <TrendingUp className="w-6 h-6" />
                Log Daily Effort
              </h3>
              <div className="flex gap-4">
                <div className="flex-grow relative">
                  <input 
                    type="number" 
                    value={logValue}
                    onChange={(e) => setLogValue(parseInt(e.target.value) || 0)}
                    className="w-full p-4 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-bold text-xl"
                    placeholder="0"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-black uppercase tracking-widest opacity-30 pointer-events-none">
                    {challenge.unit}
                  </span>
                </div>
                <button 
                  onClick={handleLogProgress}
                  className="bg-[#141414] text-[#E4E3E0] px-8 py-4 font-black uppercase tracking-widest hover:bg-[#333] transition-colors flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Log
                </button>
              </div>
            </div>
          )}

          {/* History */}
          {logs.length > 0 && (
            <div className="bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
              <h3 className="text-2xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
                <History className="w-6 h-6" />
                Quest History
              </h3>
              <div className="space-y-4">
                {logs.map((log, i) => {
                  const likes = logLikes[log.id!] || [];
                  const isLiked = auth.currentUser && likes.includes(auth.currentUser.uid);
                  const logParticipant = participants.find(p => p.userUid === log.userUid);

                  return (
                    <div key={i} className="flex justify-between items-center p-4 border-2 border-[#141414]/5 bg-gray-50/50 group">
                      <div className="flex items-center gap-4">
                        <img 
                          src={logParticipant?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${log.userUid}`} 
                          className="w-10 h-10 rounded-full border-2 border-[#141414]/10"
                          alt="Warrior"
                        />
                        <div>
                          <p className="font-black uppercase text-[10px] tracking-tighter">{logParticipant?.displayName || 'Warrior'}</p>
                          <p className="font-bold uppercase text-[8px] tracking-widest opacity-50">{format(new Date(log.date), 'EEEE, MMM d')}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="font-black text-lg">+{log.value} {challenge.unit}</p>
                          <p className="text-[8px] opacity-50 uppercase tracking-widest">{log.timestamp?.toDate ? format(log.timestamp.toDate(), 'h:mm a') : 'just now'}</p>
                        </div>
                        <button 
                          onClick={() => log.id && handleLikeLog(log.id)}
                          className={cn(
                            "flex flex-col items-center gap-1 transition-all",
                            isLiked ? "text-red-500 scale-110" : "text-[#141414] opacity-30 hover:opacity-100"
                          )}
                        >
                          <Heart className={cn("w-5 h-5", isLiked && "fill-current")} />
                          <span className="text-[8px] font-black">{likes.length}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Comments Section */}
          <Comments challengeId={challengeId} />
        </div>

        {/* Right Column: Leaderboard/Participants */}
        <div className="space-y-8">
          <div className="bg-white border-2 border-[#141414] p-6 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
            <h3 className="text-xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
              <Trophy className="w-5 h-5" />
              Leaderboard
            </h3>
            <div className="space-y-4">
              {participants.map((p, i) => (
                <div 
                  key={p.userUid} 
                  className={cn(
                    "flex items-center justify-between p-3 border-2 border-[#141414] transition-all",
                    p.userUid === auth.currentUser?.uid ? "bg-[#141414] text-[#E4E3E0] scale-105" : "bg-white"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="text-xs font-black w-4">{i + 1}</div>
                    <img 
                      src={p.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.userUid}`} 
                      className="w-8 h-8 rounded-full border-2 border-current"
                      alt={p.displayName}
                    />
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-tighter truncate w-24">
                        {p.displayName}
                      </p>
                      <p className="text-[8px] opacity-50 uppercase tracking-widest">
                        {p.isCompleted ? 'Finished' : 'In Progress'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black">{p.currentProgress}</p>
                    <p className="text-[8px] opacity-50 uppercase tracking-widest">{challenge.unit}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#141414] text-[#E4E3E0] p-6 border-2 border-[#141414] shadow-[8px_8px_0px_0px_rgba(20,20,20,0.2)]">
            <h3 className="text-xl font-black uppercase tracking-tighter mb-4">Quest Rules</h3>
            <ul className="space-y-3 text-xs font-medium opacity-70">
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Log your progress daily to maintain your streak.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Reach the goal of {challenge.goalValue} {challenge.unit} within {challenge.durationDays} days.
              </li>
              <li className="flex gap-2">
                <Medal className="w-4 h-4 shrink-0 text-yellow-500" />
                Earn the "{challenge.title} Conqueror" badge upon completion.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
