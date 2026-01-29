import { describe, it, expect } from 'vitest';
import { ModularizationService } from '../services/modularization';

describe('ModularizationService', () => {
  const service = new ModularizationService();

  describe('generateParametersFile', () => {
    it('should generate valid parameters JSON', () => {
      const params = service.generateParametersFile('dev');
      const parsed = JSON.parse(params);
      
      expect(parsed.$schema).toBeDefined();
      expect(parsed.parameters).toBeDefined();
      expect(parsed.parameters.environment.value).toBe('dev');
    });

    it('should handle different environments', () => {
      const devParams = JSON.parse(service.generateParametersFile('dev'));
      const prodParams = JSON.parse(service.generateParametersFile('prod'));
      
      expect(devParams.parameters.environment.value).toBe('dev');
      expect(prodParams.parameters.environment.value).toBe('prod');
    });
  });

  describe('generateBicepParam', () => {
    it('should generate valid bicepparam content', () => {
      const content = service.generateBicepParam('dev');
      
      expect(content).toContain('using \'./main.bicep\'');
      expect(content).toContain('param environment = \'dev\'');
    });
  });

  describe('generateReadme', () => {
    it('should generate README with resource group info', () => {
      const readme = service.generateReadme('my-rg', 42);
      
      expect(readme).toContain('my-rg');
      expect(readme).toContain('42');
      expect(readme).toContain('## Deployment');
    });
  });

  describe('splitIntoModules', () => {
    it('should split resources by type', () => {
      const bicepContent = `
resource vnet 'Microsoft.Network/virtualNetworks@2023-04-01' = {
  name: 'my-vnet'
  location: location
}

resource vm 'Microsoft.Compute/virtualMachines@2023-03-01' = {
  name: 'my-vm'
  location: location
}
`;

      const modules = service.splitIntoModules(bicepContent);
      
      // Should have networking and compute modules
      expect(modules.size).toBeGreaterThan(0);
    });
  });
});
