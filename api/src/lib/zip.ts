import archiver from 'archiver';
import { Readable } from 'stream';

export async function createZipFromFiles(files: Record<string, string>): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const archive = archiver('zip', {
      zlib: { level: 9 }
    });

    archive.on('data', (chunk) => chunks.push(chunk));
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', reject);

    // Add files to archive
    for (const [filename, content] of Object.entries(files)) {
      const stream = Readable.from([content]);
      archive.append(stream, { name: filename });
    }

    archive.finalize();
  });
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}
