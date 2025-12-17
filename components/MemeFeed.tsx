'use client';

import { db } from '@/lib/instantdb';
import type { Meme, Vote } from '@/lib/instantdb';
import MemeCard from './MemeCard';
import { useState, useEffect } from 'react';

export default function MemeFeed() {
  const { data, isLoading } = db.useQuery({
    memes: {},
    votes: {},
  });

  const [selectedMeme, setSelectedMeme] = useState<Meme | null>(null);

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

  // Handle ESC key to close fullscreen
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedMeme(null);
      }
    };

    if (selectedMeme) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [selectedMeme]);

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
    <>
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
              onImageClick={() => setSelectedMeme(meme)}
            />
          ))}
        </div>
      </div>

      {selectedMeme && (
        <div 
          className="meme-fullscreen-overlay"
          onClick={() => setSelectedMeme(null)}
        >
          <div className="meme-fullscreen-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="meme-fullscreen-close"
              onClick={() => setSelectedMeme(null)}
              aria-label="Close fullscreen"
            >
              ×
            </button>
            <img 
              src={selectedMeme.imageData} 
              alt="Meme" 
              className="meme-fullscreen-image"
            />
          </div>
        </div>
      )}
    </>
  );
}

