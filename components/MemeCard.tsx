'use client';

import { db } from '@/lib/instantdb';
import { tx } from '@instantdb/react';
import { useMemo } from 'react';

// Generate a unique ID for new entities
function generateId(): string {
  return crypto.randomUUID();
}

interface MemeCardProps {
  meme: {
    id: string;
    imageData: string;
    authorId: string;
    createdAt: number;
  };
  votes: Array<{
    id: string;
    memeId: string;
    userId: string;
  }>;
  onImageClick?: () => void;
}

export default function MemeCard({ meme, votes, onImageClick }: MemeCardProps) {
  const { user } = db.useAuth();
  
  const upvoteCount = votes.length;
  const userVoted = useMemo(
    () => user && votes.some((vote) => vote.userId === user.id),
    [votes, user]
  );

  const handleUpvote = async () => {
    if (!user) {
      alert('Please sign in to upvote memes');
      return;
    }

    // Check if user already voted
    if (userVoted) {
      // Remove vote
      const userVote = votes.find((vote) => vote.userId === user.id);
      if (userVote) {
        await db.transact(tx.votes[userVote.id].delete());
      }
    } else {
      // Add vote
      await db.transact(
        tx.votes[generateId()].update({
          memeId: meme.id,
          userId: user.id,
          createdAt: Date.now(),
        })
      );
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString();
  };

  return (
    <div className="meme-card">
      <img 
        src={meme.imageData} 
        alt="Meme" 
        className="meme-image" 
        onClick={onImageClick}
        style={{ cursor: onImageClick ? 'pointer' : 'default' }}
      />
      <div className="meme-meta">
        <span className="meme-author">Author: {meme.authorId.slice(0, 8)}...</span>
        <span className="meme-date">{formatDate(meme.createdAt)}</span>
      </div>
      <div className="upvote-section">
        <button
          className={`upvote-btn ${userVoted ? 'voted' : ''}`}
          onClick={handleUpvote}
        >
          ▲ Upvote
        </button>
        <span className="upvote-count">{upvoteCount}</span>
      </div>
    </div>
  );
}

