import { describe, it, expect, vi } from 'vitest';
import { createSession, getSession, deleteSession, updateSession } from '../lib/sessions';

describe('sessions', () => {
  it('should create a new session', () => {
    const sessionData = {
      files: { 'test.bicep': 'resource test...' },
      request: { rgName: 'test-rg' } as any
    };

    const sessionId = createSession(sessionData);
    
    expect(sessionId).toBeDefined();
    expect(typeof sessionId).toBe('string');
    expect(sessionId.length).toBeGreaterThan(0);
  });

  it('should retrieve an existing session', () => {
    const sessionData = {
      files: { 'test.bicep': 'content' },
      request: { rgName: 'test-rg' } as any
    };

    const sessionId = createSession(sessionData);
    const retrieved = getSession(sessionId);
    
    expect(retrieved).toBeDefined();
    expect(retrieved?.id).toBe(sessionId);
    expect(retrieved?.files).toEqual(sessionData.files);
  });

  it('should return undefined for non-existent session', () => {
    const retrieved = getSession('non-existent-id');
    expect(retrieved).toBeUndefined();
  });

  it('should delete a session', () => {
    const sessionData = {
      files: { 'test.bicep': 'content' },
      request: { rgName: 'test-rg' } as any
    };

    const sessionId = createSession(sessionData);
    const deleted = deleteSession(sessionId);
    
    expect(deleted).toBe(true);
    expect(getSession(sessionId)).toBeUndefined();
  });

  it('should update a session', () => {
    const sessionData = {
      files: { 'test.bicep': 'content' },
      request: { rgName: 'test-rg' } as any
    };

    const sessionId = createSession(sessionData);
    const updated = updateSession(sessionId, {
      files: { 'updated.bicep': 'new content' }
    });
    
    expect(updated).toBe(true);
    
    const retrieved = getSession(sessionId);
    expect(retrieved?.files).toEqual({ 'updated.bicep': 'new content' });
  });
});
