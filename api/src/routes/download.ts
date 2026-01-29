import { Router, Response, Request } from 'express';
import { getSession } from '../lib/sessions.js';
import { createZipFromFiles } from '../lib/zip.js';
import logger from '../lib/logger.js';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.query;

    if (!sessionId || typeof sessionId !== 'string') {
      res.status(400).json({ error: 'Session ID is required' });
      return;
    }

    logger.info({ sessionId }, 'Downloading session files');

    const session = getSession(sessionId);
    
    if (!session) {
      res.status(404).json({ error: 'Session not found or expired' });
      return;
    }

    // Create ZIP from files
    const zipBuffer = await createZipFromFiles(session.files);

    // Set headers
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="bicep-${session.request.rgName}-${Date.now()}.zip"`);
    res.setHeader('Content-Length', zipBuffer.length);

    res.send(zipBuffer);

  } catch (error: any) {
    logger.error({ error }, 'Download failed');
    res.status(500).json({ 
      error: 'Download failed',
      message: error.message 
    });
  }
});

export default router;
