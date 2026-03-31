import { WarriorClass } from './types';
import { Shield, Footprints, Mountain, Dumbbell } from 'lucide-react';

export interface Perk {
  id: string;
  name: string;
  description: string;
  cost: number;
  icon: any;
  type: 'passive' | 'active';
}

export const PERKS: Perk[] = [
  {
    id: 'xp_boost_1',
    name: 'Scholar\'s Focus',
    description: '+5% XP from all sources.',
    cost: 100,
    icon: Shield,
    type: 'passive'
  },
  {
    id: 'gold_boost_1',
    name: 'Merchant\'s Eye',
    description: '+5% Gold from all sources.',
    cost: 100,
    icon: Mountain,
    type: 'passive'
  },
  {
    id: 'reroll_discount',
    name: 'Bounty Hunter',
    description: 'Bounty rerolls cost 5 Gold instead of 10.',
    cost: 250,
    icon: Footprints,
    type: 'passive'
  },
  {
    id: 'mastery_boost',
    name: 'Master\'s Will',
    description: 'Daily Mastery bonus increased by 50 XP.',
    cost: 500,
    icon: Dumbbell,
    type: 'passive'
  }
];

export const WARRIOR_CLASSES = [
  { 
    name: 'Vanguard' as WarriorClass, 
    icon: Shield, 
    description: 'Masters of defense and core strength. +10% XP on Easy bounties.', 
    color: 'text-blue-500' 
  },
  { 
    name: 'Strider' as WarriorClass, 
    icon: Footprints, 
    description: 'Agile warriors of endurance and speed. +10% XP on Medium bounties.', 
    color: 'text-green-500' 
  },
  { 
    name: 'Zenith' as WarriorClass, 
    icon: Mountain, 
    description: 'Seekers of balance and flexibility. +10% XP on Hard bounties.', 
    color: 'text-purple-500' 
  },
  { 
    name: 'Ironclad' as WarriorClass, 
    icon: Dumbbell, 
    description: 'Unyielding titans of heavy lifting. +10% XP on Elite bounties.', 
    color: 'text-red-500' 
  }
];
