import { Router, Response } from 'express';
import { AuthRequest } from '../lib/auth.js';
import { ResourceGraphService } from '../services/resourceGraph.js';
import logger from '../lib/logger.js';

const router = Router();

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { rg } = req.query;

    if (!rg || typeof rg !== 'string') {
      res.status(400).json({ error: 'Resource group name (rg) is required' });
      return;
    }

    if (!req.token) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    logger.info({ user: req.user?.oid, resourceGroup: rg }, 'Fetching resources');

    const rgService = new ResourceGraphService(req.token);
    
    // Get all subscriptions
    const subscriptions = await rgService.getAllSubscriptions();
    const subscriptionIds = subscriptions.map(sub => sub.id);

    if (subscriptionIds.length === 0) {
      res.json([]);
      return;
    }

    // Get resources in the specified resource group
    const resources = await rgService.getResourcesInResourceGroup(
      subscriptionIds,
      rg
    );

    res.json(resources);
  } catch (error: any) {
    logger.error({ error }, 'Failed to fetch resources');
    res.status(500).json({ 
      error: 'Failed to retrieve resources',
      message: error.message 
    });
  }
});

export default router;
