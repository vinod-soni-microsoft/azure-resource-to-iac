import { Router, Response } from 'express';
import { AuthRequest } from '../lib/auth.js';
import { ResourceGraphService } from '../services/resourceGraph.js';
import logger from '../lib/logger.js';

const router = Router();

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    if (!req.token) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    logger.info({ user: req.user?.oid }, 'Fetching resource groups');

    const rgService = new ResourceGraphService(req.token);
    
    // Get all subscriptions the user has access to
    const subscriptions = await rgService.getAllSubscriptions();
    const subscriptionIds = subscriptions.map(sub => sub.id);

    if (subscriptionIds.length === 0) {
      res.json([]);
      return;
    }

    // Get resource groups across all subscriptions
    const resourceGroups = await rgService.getResourceGroups(subscriptionIds);

    res.json(resourceGroups);
  } catch (error: any) {
    logger.error({ error }, 'Failed to fetch resource groups');
    res.status(500).json({ 
      error: 'Failed to retrieve resource groups',
      message: error.message 
    });
  }
});

export default router;
