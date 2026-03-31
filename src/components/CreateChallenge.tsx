import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp, doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { ArrowLeft, Plus, ChevronRight, Info } from 'lucide-react';
import { cn } from '../lib/utils';

interface CreateChallengeProps {
  onCancel: () => void;
  onSuccess: () => void;
}

export default function CreateChallenge({ onCancel, onSuccess }: CreateChallengeProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'pushups',
    goalValue: 100,
    unit: 'reps',
    durationDays: 30,
    startDate: new Date().toISOString().split('T')[0],
    isPublic: true,
    difficulty: 'Medium'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setLoading(true);
    try {
      const challengeRef = await addDoc(collection(db, 'challenges'), {
        ...formData,
        creatorUid: auth.currentUser.uid,
        participantCount: 1,
        createdAt: serverTimestamp(),
        startDate: new Date(formData.startDate).toISOString()
      });

      // Add creator as first participant
      const participantRef = doc(db, 'challenges', challengeRef.id, 'participants', auth.currentUser.uid);
      await setDoc(participantRef, {
        challengeId: challengeRef.id,
        userUid: auth.currentUser.uid,
        displayName: auth.currentUser.displayName,
        photoURL: auth.currentUser.photoURL,
        joinedAt: new Date().toISOString(),
        currentProgress: 0,
        isCompleted: false
      });

      onSuccess();
    } catch (error) {
      console.error('Error creating challenge:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <button 
        onClick={onCancel}
        className="flex items-center gap-2 mb-8 font-bold uppercase text-xs tracking-widest hover:opacity-70 transition-opacity"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Arena
      </button>

      <div className="bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
        <h2 className="text-3xl font-black uppercase tracking-tighter mb-8">Forge New Quest</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest opacity-50">Quest Title</label>
            <input 
              required
              type="text" 
              placeholder="e.g., 30 Days of Iron"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full p-4 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-bold text-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest opacity-50">Category</label>
              <select 
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full p-4 border-2 border-[#141414] focus:outline-none bg-white font-bold uppercase tracking-widest text-xs"
              >
                <option value="pushups">Pushups</option>
                <option value="running">Running</option>
                <option value="walking">Walking</option>
                <option value="plank">Plank</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest opacity-50">Goal Value</label>
              <div className="flex gap-2">
                <input 
                  required
                  type="number" 
                  value={formData.goalValue}
                  onChange={(e) => setFormData({ ...formData, goalValue: parseInt(e.target.value) })}
                  className="w-full p-4 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-bold"
                />
                <input 
                  required
                  type="text" 
                  placeholder="reps"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  className="w-32 p-4 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-bold text-center"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest opacity-50">Duration (Days)</label>
              <input 
                required
                type="number" 
                value={formData.durationDays}
                onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) })}
                className="w-full p-4 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest opacity-50">Start Date</label>
              <input 
                required
                type="date" 
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full p-4 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest opacity-50">Difficulty</label>
              <select 
                value={formData.difficulty}
                onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
                className="w-full p-4 border-2 border-[#141414] focus:outline-none bg-white font-bold uppercase tracking-widest text-xs"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Elite">Elite</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest opacity-50">Description</label>
            <textarea 
              rows={4}
              placeholder="What are the rules of this quest?"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-4 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-medium"
            />
          </div>

          <div className="flex items-center gap-3 p-4 bg-gray-50 border-2 border-[#141414] border-dashed">
            <Info className="w-5 h-5 opacity-50" />
            <p className="text-xs font-medium opacity-70">
              This quest will be public and visible to all warriors in the arena.
            </p>
          </div>

          <button 
            disabled={loading}
            type="submit"
            className="w-full bg-[#141414] text-[#E4E3E0] py-6 px-6 font-black uppercase tracking-widest hover:bg-[#333] transition-colors flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {loading ? 'Forging...' : 'Forge Quest'}
            <ChevronRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
