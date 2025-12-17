import { init, i } from '@instantdb/react';

const APP_ID = 'ee1b0561-3017-464b-b11c-1f87f4b262d0';

const schema = i.schema({
  entities: {
    memes: i.entity({
      imageData: i.string(),
      authorId: i.string(),
      createdAt: i.number(),
    }),
    votes: i.entity({
      memeId: i.string(),
      userId: i.string(),
      createdAt: i.number(),
    }),
  },
});

export const db = init({ 
  appId: APP_ID,
  schema,
});

export type Meme = {
  id: string;
  imageData: string;
  authorId: string;
  createdAt: number;
};

export type Vote = {
  id: string;
  memeId: string;
  userId: string;
  createdAt: number;
};

