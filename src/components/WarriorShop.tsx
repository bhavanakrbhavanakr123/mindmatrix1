import React, { useState } from 'react';
import { ShoppingBag, Coins, CheckCircle2, Lock, Shield, Zap, TrendingUp, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from '../firebase';
import { doc, updateDoc, arrayUnion, increment, getDoc } from 'firebase/firestore';
import { UserProfile } from '../types';
import { PERKS, Perk } from '../constants';

interface WarriorShopProps {
  userProfile: UserProfile | null;
  onClose: () => void;
}

export default function WarriorShop({ userProfile, onClose }: WarriorShopProps) {
  const [buying, setBuying] = useState<string | null>(null);

  const handleBuyPerk = async (perk: Perk) => {
    if (!auth.currentUser || !userProfile) return;
    if ((userProfile.gold || 0) < perk.cost) {
      alert('Not enough Gold!');
      return;
    }
    if (userProfile.unlockedPerks?.includes(perk.id)) {
      alert('You already own this perk!');
      return;
    }

    setBuying(perk.id);
    const userRef = doc(db, 'users', auth.currentUser.uid);

    try {
      await updateDoc(userRef, {
        gold: increment(-perk.cost),
        unlockedPerks: arrayUnion(perk.id)
      });
      // The parent component should ideally re-fetch or update the profile state
    } catch (error) {
      console.error('Failed to buy perk:', error);
    } finally {
      setBuying(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/90 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white border-4 border-[#141414] w-full max-w-2xl overflow-hidden shadow-[12px_12px_0px_0px_rgba(20,20,20,0.5)]"
      >
        {/* Header */}
        <div className="bg-[#141414] text-[#E4E3E0] p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-yellow-500 p-2 text-[#141414]">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tighter">Warrior Shop</h2>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-50">Exchange Gold for Passive Perks</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white/10 px-4 py-2 border border-white/20">
            <Coins className="w-4 h-4 text-yellow-500" />
            <span className="text-xl font-black">{userProfile?.gold || 0}</span>
          </div>
        </div>

        {/* Perks Grid */}
        <div className="p-8 max-h-[60vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PERKS.map((perk) => {
              const isOwned = userProfile?.unlockedPerks?.includes(perk.id);
              const canAfford = (userProfile?.gold || 0) >= perk.cost;

              return (
                <div 
                  key={perk.id}
                  className={`border-2 border-[#141414] p-4 flex flex-col justify-between transition-all ${
                    isOwned ? 'bg-gray-50 opacity-70' : 'hover:shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={`p-2 ${isOwned ? 'bg-gray-200' : 'bg-[#141414] text-[#E4E3E0]'}`}>
                        <perk.icon className="w-5 h-5" />
                      </div>
                      {isOwned ? (
                        <span className="text-[8px] font-black uppercase tracking-widest text-green-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Owned
                        </span>
                      ) : (
                        <div className="flex items-center gap-1 text-yellow-600">
                          <Coins className="w-3 h-3" />
                          <span className="text-xs font-black">{perk.cost}</span>
                        </div>
                      )}
                    </div>
                    <h3 className="font-black uppercase tracking-tight mb-1">{perk.name}</h3>
                    <p className="text-[10px] font-medium leading-relaxed opacity-70 mb-4">{perk.description}</p>
                  </div>

                  {!isOwned && (
                    <button
                      onClick={() => handleBuyPerk(perk)}
                      disabled={!canAfford || buying === perk.id}
                      className={`w-full py-2 text-[10px] font-black uppercase tracking-widest border-2 border-[#141414] transition-all ${
                        canAfford 
                          ? 'bg-[#141414] text-[#E4E3E0] hover:bg-yellow-500 hover:text-[#141414]' 
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {buying === perk.id ? 'Processing...' : canAfford ? 'Buy Perk' : 'Not Enough Gold'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t-4 border-[#141414] flex justify-end">
          <button 
            onClick={onClose}
            className="px-8 py-3 bg-[#141414] text-[#E4E3E0] text-xs font-black uppercase tracking-widest hover:bg-yellow-500 hover:text-[#141414] transition-all"
          >
            Close Shop
          </button>
        </div>
      </motion.div>
    </div>
  );
}
