import { describe, it, expect } from 'vitest';
import { createZipFromFiles, sanitizeFilename } from '../lib/zip';

describe('zip utilities', () => {
  describe('createZipFromFiles', () => {
    it('should create a zip buffer from files', async () => {
      const files = {
        'test.txt': 'Hello World',
        'folder/nested.txt': 'Nested content'
      };

      const buffer = await createZipFromFiles(files);
      
      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(0);
    });

    it('should handle empty files object', async () => {
      const buffer = await createZipFromFiles({});
      expect(buffer).toBeInstanceOf(Buffer);
    });
  });

  describe('sanitizeFilename', () => {
    it('should sanitize special characters', () => {
      expect(sanitizeFilename('test file.txt')).toBe('test_file.txt');
      expect(sanitizeFilename('file@#$%.txt')).toBe('file____.txt');
    });

    it('should preserve valid characters', () => {
      expect(sanitizeFilename('valid-file_name.txt')).toBe('valid-file_name.txt');
      expect(sanitizeFilename('file123.bicep')).toBe('file123.bicep');
    });
  });
});
