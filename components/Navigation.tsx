'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { db } from '@/lib/instantdb';

export default function Navigation() {
  const pathname = usePathname();
  const { user } = db.useAuth();

  return (
    <nav className="nav">
      <div className="nav-links">
        <Link
          href="/"
          className={`nav-link ${pathname === '/' ? 'active' : ''}`}
        >
          Feed
        </Link>
        <Link
          href="/create"
          className={`nav-link ${pathname === '/create' ? 'active' : ''}`}
        >
          Create Meme
        </Link>
      </div>
      <div className="user-info">
        {user ? (
          <>
            <span>{user.email}</span>
            <button
              onClick={() => db.auth.signOut()}
              className="btn-small btn-delete"
              style={{ margin: 0 }}
            >
              Sign Out
            </button>
          </>
        ) : (
          <Link href="/auth" className="nav-link">
            Sign In
          </Link>
        )}
      </div>
    </nav>
  );
}

