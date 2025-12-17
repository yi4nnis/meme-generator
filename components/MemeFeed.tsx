'use client';

import { db } from '@/lib/instantdb';
import type { Meme, Vote } from '@/lib/instantdb';
import MemeCard from './MemeCard';

export default function MemeFeed() {
  const { data, isLoading } = db.useQuery({
    memes: {},
    votes: {},
  });

  const memes = (data?.memes || []) as Meme[];
  const votes = (data?.votes || []) as Vote[];

  // Sort memes by creation date (newest first)
  const sortedMemes = [...memes].sort((a, b) => b.createdAt - a.createdAt);

  // Group votes by memeId
  const votesByMeme = votes.reduce((acc: Record<string, typeof votes>, vote) => {
    if (!acc[vote.memeId]) {
      acc[vote.memeId] = [];
    }
    acc[vote.memeId].push(vote);
    return acc;
  }, {});

  if (isLoading) {
    return (
      <div className="meme-feed">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          Loading memes...
        </div>
      </div>
    );
  }

  if (sortedMemes.length === 0) {
    return (
      <div className="meme-feed">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <h2>No memes yet!</h2>
          <p>Be the first to create and share a meme.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="meme-feed">
      <h1 className="app-title" style={{ textAlign: 'center', marginBottom: '32px', color: 'white' }}>
        Meme Feed
      </h1>
      <div className="meme-grid">
        {sortedMemes.map((meme) => (
          <MemeCard
            key={meme.id}
            meme={meme}
            votes={votesByMeme[meme.id] || []}
          />
        ))}
      </div>
    </div>
  );
}

