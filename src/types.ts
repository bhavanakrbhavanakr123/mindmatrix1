export type WarriorClass = 'Vanguard' | 'Strider' | 'Zenith' | 'Ironclad' | 'None';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  badges?: string[];
  badgeCount?: number;
  warriorClass?: WarriorClass;
  streak?: number;
  xp?: number;
  level?: number;
  gold?: number;
  unlockedPerks?: string[];
  bountyStreak?: number;
  lastMasteryDate?: string;
  dailyRerolls?: number;
  lastRerollDate?: string;
  masteryClaimedDate?: string;
  lastLoginDate?: string;
  createdAt: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: 'pushups' | 'running' | 'walking' | 'plank' | 'custom';
  goalValue: number;
  unit: string;
  durationDays: number;
  startDate: string;
  creatorUid: string;
  participantCount: number;
  isPublic: boolean;
  difficulty?: 'Easy' | 'Medium' | 'Hard' | 'Elite';
  createdAt: string;
}

export interface Participant {
  challengeId: string;
  userUid: string;
  displayName: string;
  photoURL?: string;
  joinedAt: string;
  currentProgress: number;
  isCompleted: boolean;
}

export interface ProgressLog {
  id?: string;
  challengeId: string;
  userUid: string;
  date: string; // YYYY-MM-DD
  value: number;
  timestamp: any; // Using any for serverTimestamp compatibility
}

export interface Comment {
  id?: string;
  challengeId: string;
  userUid: string;
  displayName: string;
  photoURL?: string;
  text: string;
  timestamp: any;
}

export interface Like {
  userUid: string;
  timestamp: any;
}
