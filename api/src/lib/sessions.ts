import { nanoid } from 'nanoid';
import { SessionData } from '../types/index.js';

// In-memory session store (use Redis in production)
const sessions = new Map<string, SessionData>();

// Clean up old sessions (older than 1 hour)
setInterval(() => {
  const now = new Date();
  for (const [id, session] of sessions.entries()) {
    const age = now.getTime() - session.createdAt.getTime();
    if (age > 3600000) { // 1 hour
      sessions.delete(id);
    }
  }
}, 300000); // Every 5 minutes

export function createSession(data: Omit<SessionData, 'id' | 'createdAt'>): string {
  const id = nanoid();
  sessions.set(id, {
    ...data,
    id,
    createdAt: new Date()
  });
  return id;
}

export function getSession(id: string): SessionData | undefined {
  return sessions.get(id);
}

export function deleteSession(id: string): boolean {
  return sessions.delete(id);
}

export function updateSession(id: string, data: Partial<SessionData>): boolean {
  const session = sessions.get(id);
  if (!session) return false;
  
  sessions.set(id, { ...session, ...data });
  return true;
}
