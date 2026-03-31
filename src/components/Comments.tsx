import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Comment } from '../types';
import { Send, Trash2, MessageSquare } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface CommentsProps {
  challengeId: string;
}

export default function Comments({ challengeId }: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'challenges', challengeId, 'comments'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const commentsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Comment[];
      setComments(commentsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [challengeId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !newComment.trim()) return;

    try {
      await addDoc(collection(db, 'challenges', challengeId, 'comments'), {
        challengeId,
        userUid: auth.currentUser.uid,
        displayName: auth.currentUser.displayName || 'Anonymous',
        photoURL: auth.currentUser.photoURL,
        text: newComment.trim(),
        timestamp: serverTimestamp()
      });
      setNewComment('');
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, 'challenges', challengeId, 'comments', commentId));
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  return (
    <div className="bg-white border-2 border-[#141414] p-8 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
      <h3 className="text-2xl font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
        <MessageSquare className="w-6 h-6" />
        War Room Chat
      </h3>

      <form onSubmit={handleSubmit} className="mb-8 flex gap-2">
        <input 
          type="text" 
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Drop some motivation..."
          className="flex-grow p-4 border-2 border-[#141414] focus:outline-none focus:bg-gray-50 font-medium"
        />
        <button 
          type="submit"
          className="bg-[#141414] text-[#E4E3E0] px-6 py-4 font-black uppercase tracking-widest hover:bg-[#333] transition-colors"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>

      <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
        {comments.map((comment) => (
          <div key={comment.id} className="flex gap-4 group">
            <img 
              src={comment.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.userUid}`} 
              className="w-10 h-10 rounded-full border-2 border-[#141414] shrink-0"
              alt={comment.displayName}
            />
            <div className="flex-grow">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-black uppercase tracking-tighter">{comment.displayName}</span>
                <span className="text-[10px] opacity-50 uppercase tracking-widest">
                  {comment.timestamp?.toDate ? formatDistanceToNow(comment.timestamp.toDate()) : 'just now'} ago
                </span>
              </div>
              <div className="relative bg-gray-50 p-4 border-2 border-[#141414]/5">
                <p className="text-sm font-medium leading-relaxed">{comment.text}</p>
                {auth.currentUser?.uid === comment.userUid && (
                  <button 
                    onClick={() => comment.id && handleDelete(comment.id)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {comments.length === 0 && !loading && (
          <div className="text-center py-12 border-2 border-dashed border-[#141414]/10">
            <p className="text-xs font-bold uppercase tracking-widest opacity-30">Silence is deafening. Say something!</p>
          </div>
        )}
      </div>
    </div>
  );
}
