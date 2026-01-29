import { describe, it, expect, beforeEach } from 'vitest';
import { categorizeResource } from '../lib/moduleMapping';
import { ModuleCategory } from '../types';

describe('moduleMapping', () => {
  describe('categorizeResource', () => {
    it('should categorize networking resources', () => {
      expect(categorizeResource('Microsoft.Network/virtualNetworks')).toBe(ModuleCategory.Networking);
      expect(categorizeResource('Microsoft.Network/publicIPAddresses')).toBe(ModuleCategory.Networking);
      expect(categorizeResource('Microsoft.Cdn/profiles')).toBe(ModuleCategory.Networking);
    });

    it('should categorize compute resources', () => {
      expect(categorizeResource('Microsoft.Compute/virtualMachines')).toBe(ModuleCategory.Compute);
      expect(categorizeResource('Microsoft.Compute/disks')).toBe(ModuleCategory.Compute);
    });

    it('should categorize storage resources', () => {
      expect(categorizeResource('Microsoft.Storage/storageAccounts')).toBe(ModuleCategory.Storage);
    });

    it('should categorize database resources', () => {
      expect(categorizeResource('Microsoft.Sql/servers')).toBe(ModuleCategory.Databases);
      expect(categorizeResource('Microsoft.DocumentDB/databaseAccounts')).toBe(ModuleCategory.Databases);
      expect(categorizeResource('Microsoft.Cache/redis')).toBe(ModuleCategory.Databases);
    });

    it('should categorize container resources', () => {
      expect(categorizeResource('Microsoft.ContainerService/managedClusters')).toBe(ModuleCategory.Containers);
      expect(categorizeResource('Microsoft.ContainerRegistry/registries')).toBe(ModuleCategory.Containers);
      expect(categorizeResource('Microsoft.App/containerApps')).toBe(ModuleCategory.Containers);
    });

    it('should categorize app service resources', () => {
      expect(categorizeResource('Microsoft.Web/sites')).toBe(ModuleCategory.App);
      expect(categorizeResource('Microsoft.Web/serverFarms')).toBe(ModuleCategory.App);
    });

    it('should categorize identity resources', () => {
      expect(categorizeResource('Microsoft.KeyVault/vaults')).toBe(ModuleCategory.Identity);
      expect(categorizeResource('Microsoft.ManagedIdentity/userAssignedIdentities')).toBe(ModuleCategory.Identity);
    });

    it('should categorize unknown resources as misc', () => {
      expect(categorizeResource('Microsoft.Unknown/resources')).toBe(ModuleCategory.Misc);
      expect(categorizeResource('Custom.Provider/type')).toBe(ModuleCategory.Misc);
    });
  });
});
