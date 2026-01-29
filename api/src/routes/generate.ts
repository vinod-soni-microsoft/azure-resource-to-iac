import { Router, Response } from 'express';
import { AuthRequest } from '../lib/auth.js';
import { GenerationRequestSchema, GenerationDiagnostic, ModuleCategory } from '../types/index.js';
import { ResourceGraphService } from '../services/resourceGraph.js';
import { ExportTemplateService } from '../services/exportTemplate.js';
import { BicepService } from '../services/bicep.js';
import { RbacService } from '../services/rbac.js';
import { PolicyService } from '../services/policy.js';
import { LockService } from '../services/locks.js';
import { DiagnosticsService } from '../services/diagnostics.js';
import { GapFixerService } from '../services/gapFixer.js';
import { ModularizationService } from '../services/modularization.js';
import { createSession } from '../lib/sessions.js';
import logger from '../lib/logger.js';

const router = Router();

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    // Validate request
    const validationResult = GenerationRequestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      res.status(400).json({ 
        error: 'Invalid request',
        details: validationResult.error.issues 
      });
      return;
    }

    const request = validationResult.data;
    
    if (!req.token || !req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    logger.info({ 
      user: req.user.oid, 
      resourceGroup: request.rgName,
      options: request 
    }, 'Starting Bicep generation');

    const diagnostics: GenerationDiagnostic[] = [];
    const files: Record<string, string> = {};

    try {
      // Step 1: Discover resources
      diagnostics.push({
        level: 'info',
        message: 'Discovering resources...'
      });

      const rgService = new ResourceGraphService(req.token);
      const subscriptions = await rgService.getAllSubscriptions();
      const subscriptionIds = subscriptions.map(sub => sub.id);

      if (subscriptionIds.length === 0) {
        throw new Error('No accessible subscriptions found');
      }

      let targetResourceIds: string[] | undefined;
      let subscriptionId: string;
      
      if (!request.includeAllResources && request.resourceIds) {
        targetResourceIds = request.resourceIds;
        // Extract subscription ID from the first resource ID
        const match = targetResourceIds[0].match(/\/subscriptions\/([^\/]+)\//);
        if (match) {
          subscriptionId = match[1];
        } else {
          subscriptionId = subscriptionIds[0];
        }
        
        // Query with specific subscription
        const resources = await rgService.getResourcesInResourceGroup(
          [subscriptionId],
          request.rgName,
          targetResourceIds
        );

        if (resources.length === 0) {
          throw new Error('No resources found in resource group');
        }
        
        diagnostics.push({
          level: 'info',
          message: `Found ${resources.length} resources to export`
        });

        // Continue with these specific resources
        var finalResources = resources;
      } else {
        // When including all resources, we need to search all subscriptions
        // to find which one contains this resource group
        logger.info({ resourceGroupName: request.rgName, subscriptionCount: subscriptionIds.length }, 
          'Searching all subscriptions for resource group');
        
        const resources = await rgService.getResourcesInResourceGroup(
          subscriptionIds,
          request.rgName
        );

        if (resources.length === 0) {
          throw new Error('No resources found in resource group');
        }
        
        // Extract subscription from first found resource
        const match = resources[0].id.match(/\/subscriptions\/([^\/]+)\//);
        if (match) {
          subscriptionId = match[1];
        } else {
          subscriptionId = subscriptionIds[0];
        }
        
        diagnostics.push({
          level: 'info',
          message: `Found ${resources.length} resources to export`
        });

        var finalResources = resources;
      }

      // Step 2: Export ARM template
      diagnostics.push({
        level: 'info',
        message: 'Exporting ARM template...'
      });

      const exportService = new ExportTemplateService(req.token, subscriptionId);
      
      let armTemplate: any;
      
      if (finalResources.length > 200) {
        // Batch export for large resource groups
        diagnostics.push({
          level: 'warning',
          message: 'Large resource group detected. Using batch export.'
        });

        const resourceIds = finalResources.map(r => r.id);
        const templates = await exportService.batchExportResources(
          request.rgName,
          resourceIds,
          150
        );

        armTemplate = exportService.mergeTemplates(templates);
      } else {
        armTemplate = await exportService.exportResourceGroup(
          request.rgName,
          {
            resources: targetResourceIds || ['*'],
            options: {
              includeParameterDefaultValue: request.parameterize,
              skipResourceNameParameterization: !request.parameterize
            }
          }
        );
      }

      // Step 3: Apply gap-fixer to ARM template (if enabled)
      if (request.runGapFixer) {
        diagnostics.push({
          level: 'info',
          message: 'Running AI gap-fixer on ARM template...'
        });

        try {
          const gapFixer = new GapFixerService();
          const fixResult = await gapFixer.fixARMTemplate(armTemplate);
          
          armTemplate = JSON.parse(fixResult.fixedContent);
          
          fixResult.changes.forEach(change => {
            diagnostics.push({ level: 'info', message: change });
          });
          
          fixResult.warnings.forEach(warning => {
            diagnostics.push({ level: 'warning', message: warning });
          });
        } catch (error: any) {
          diagnostics.push({
            level: 'warning',
            message: `Gap-fixer failed: ${error.message}. Continuing with original template.`
          });
        }
      }

      // Step 4: Decompile to Bicep
      diagnostics.push({
        level: 'info',
        message: 'Decompiling ARM to Bicep...'
      });

      const bicepService = new BicepService();
      let bicepContent = await bicepService.decompile(armTemplate);

      // Step 5: Modularize (if enabled)
      const modularizationService = new ModularizationService();
      
      if (request.modularize) {
        diagnostics.push({
          level: 'info',
          message: 'Splitting into modular Bicep files...'
        });

        const modules = modularizationService.splitIntoModules(bicepContent);

        // Generate module files
        for (const [category, content] of modules.entries()) {
          const filename = `modules/${category}.bicep`;
          
          let finalContent = content;
          
          // Apply gap-fixer to each module (if enabled)
          if (request.runGapFixer) {
            try {
              const gapFixer = new GapFixerService();
              const fixResult = await gapFixer.fixBicepCode(content, `Module: ${category}`);
              finalContent = fixResult.fixedContent;
            } catch (error) {
              // Continue with original if gap-fixer fails
            }
          }

          files[filename] = finalContent;
        }

        // Step 6: Add RBAC module (if enabled)
        if (request.includeRbac) {
          diagnostics.push({
            level: 'info',
            message: 'Exporting RBAC role assignments...'
          });

          try {
            const rbacService = new RbacService(req.token, subscriptionId);
            const rgAssignments = await rbacService.getRoleAssignmentsForResourceGroup(request.rgName);
            
            const resourceIds = finalResources.map(r => r.id);
            const resourceAssignments = await rbacService.getRoleAssignmentsForResources(resourceIds);
            
            const allAssignments = [...rgAssignments, ...resourceAssignments];
            
            if (allAssignments.length > 0) {
              const rbacModule = rbacService.generateRbacModule(allAssignments);
              files['modules/rbac.bicep'] = rbacModule;
              
              diagnostics.push({
                level: 'info',
                message: `Added ${allAssignments.length} role assignments`
              });
            }
          } catch (error: any) {
            diagnostics.push({
              level: 'warning',
              message: `RBAC export failed: ${error.message}`
            });
          }
        }

        // Step 7: Add Policy module (if enabled)
        if (request.includePolicy) {
          diagnostics.push({
            level: 'info',
            message: 'Exporting policy assignments...'
          });

          try {
            const policyService = new PolicyService(req.token, subscriptionId);
            const assignments = await policyService.getPolicyAssignmentsForResourceGroup(request.rgName);
            
            if (assignments.length > 0) {
              const policyModule = policyService.generatePolicyModule(assignments);
              files['modules/policy.bicep'] = policyModule;
              
              diagnostics.push({
                level: 'info',
                message: `Added ${assignments.length} policy assignments`
              });
            }
          } catch (error: any) {
            diagnostics.push({
              level: 'warning',
              message: `Policy export failed: ${error.message}`
            });
          }
        }

        // Step 8: Add Locks module (if enabled)
        if (request.includeLocks) {
          diagnostics.push({
            level: 'info',
            message: 'Exporting resource locks...'
          });

          try {
            const lockService = new LockService(req.token, subscriptionId);
            const rgLocks = await lockService.getLocksForResourceGroup(request.rgName);
            
            const resourceIds = finalResources.map(r => r.id);
            const resourceLocks = await lockService.getLocksForResources(resourceIds);
            
            const allLocks = [...rgLocks, ...resourceLocks];
            
            if (allLocks.length > 0) {
              const locksModule = lockService.generateLocksModule(allLocks);
              files['modules/locks.bicep'] = locksModule;
              
              diagnostics.push({
                level: 'info',
                message: `Added ${allLocks.length} resource locks`
              });
            }
          } catch (error: any) {
            diagnostics.push({
              level: 'warning',
              message: `Locks export failed: ${error.message}`
            });
          }
        }

        // Step 9: Add Diagnostics module (if enabled)
        if (request.includeDiagnostics) {
          diagnostics.push({
            level: 'info',
            message: 'Exporting diagnostic settings...'
          });

          try {
            const diagnosticsService = new DiagnosticsService(req.token, subscriptionId);
            const resourceIds = finalResources.map(r => r.id);
            const settings = await diagnosticsService.getDiagnosticSettingsForResources(resourceIds);
            
            if (settings.length > 0) {
              const diagnosticsModule = diagnosticsService.generateDiagnosticsModule(settings);
              files['modules/diagnostics.bicep'] = diagnosticsModule;
              
              diagnostics.push({
                level: 'info',
                message: `Added ${settings.length} diagnostic settings`
              });
            }
          } catch (error: any) {
            diagnostics.push({
              level: 'warning',
              message: `Diagnostics export failed: ${error.message}`
            });
          }
        }

        // Generate main.bicep
        const moduleCategories = new Map<ModuleCategory, string>();
        for (const filename of Object.keys(files)) {
          if (filename.startsWith('modules/')) {
            const category = filename.replace('modules/', '').replace('.bicep', '') as ModuleCategory;
            moduleCategories.set(category, files[filename]);
          }
        }

        files['main.bicep'] = modularizationService.generateMainBicep(
          moduleCategories,
          request.includeRbac,
          request.includePolicy,
          request.includeLocks,
          request.includeDiagnostics
        );

        // Generate parameters file
        files['parameters/dev.parameters.json'] = modularizationService.generateParametersFile('dev');
        files['parameters/prod.parameters.json'] = modularizationService.generateParametersFile('prod');
        
        // Generate bicepparam alternative
        files['parameters/dev.bicepparam'] = modularizationService.generateBicepParam('dev');
        
        // Generate README
        files['README.md'] = modularizationService.generateReadme(
          request.rgName,
          finalResources.length
        );

      } else {
        // Single file mode
        if (request.runGapFixer) {
          const gapFixer = new GapFixerService();
          const fixResult = await gapFixer.fixBicepCode(bicepContent);
          bicepContent = fixResult.fixedContent;
          
          fixResult.changes.forEach(change => {
            diagnostics.push({ level: 'info', message: change });
          });
        }

        files['main.bicep'] = bicepContent;
        files['parameters.json'] = modularizationService.generateParametersFile();
      }

      diagnostics.push({
        level: 'info',
        message: `Generation complete! Created ${Object.keys(files).length} files.`
      });

      // Create session
      const sessionId = createSession({ files, request });

      res.json({
        sessionId,
        files,
        diagnostics
      });

    } catch (error: any) {
      logger.error({ 
        error,
        message: error?.message,
        stack: error?.stack,
        details: error?.toString()
      }, 'Generation failed');

      diagnostics.push({
        level: 'error',
        message: `Generation failed: ${error?.message || error?.toString() || 'Unknown error'}`
      });

      res.status(500).json({
        error: 'Generation failed',
        message: error?.message || error?.toString() || 'Unknown error',
      });
    }

  } catch (error: any) {
    logger.error({ error }, 'Request processing failed');
    res.status(500).json({ 
      error: 'Request processing failed',
      message: error.message 
    });
  }
});

export default router;
