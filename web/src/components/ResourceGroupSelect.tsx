import { useEffect, useState } from 'react';
import {
  FormControl,
  FormLabel,
  Select,
  Spinner,
  Box,
  Text
} from '@chakra-ui/react';
import { apiClient } from '../api/client';
import { useAppStore } from '../store/appStore';
import type { ResourceGroupSummary } from '../types';

export function ResourceGroupSelect() {
  const {
    resourceGroups,
    selectedResourceGroup,
    resourceGroupsLoading,
    setResourceGroups,
    setSelectedResourceGroup,
    setResourceGroupsLoading
  } = useAppStore();

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadResourceGroups();
  }, []);

  const loadResourceGroups = async () => {
    try {
      setResourceGroupsLoading(true);
      setError(null);
      const rgs = await apiClient.getResourceGroups();
      setResourceGroups(rgs);
    } catch (err: any) {
      setError(err.message || 'Failed to load resource groups');
      console.error('Failed to load resource groups:', err);
    } finally {
      setResourceGroupsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const rgName = e.target.value;
    if (!rgName) {
      setSelectedResourceGroup(null);
      return;
    }
    
    const rg = resourceGroups.find(r => r.name === rgName);
    if (rg) {
      setSelectedResourceGroup(rg);
    }
  };

  return (
    <FormControl>
      <FormLabel fontWeight="bold">Resource Group</FormLabel>
      <Select
        placeholder={resourceGroupsLoading ? 'Loading...' : 'Select a resource group'}
        value={selectedResourceGroup?.name || ''}
        onChange={handleChange}
        isDisabled={resourceGroupsLoading || resourceGroups.length === 0}
        icon={resourceGroupsLoading ? <Spinner size="sm" /> : undefined}
      >
        {resourceGroups.map((rg) => (
          <option key={rg.id} value={rg.name}>
            {rg.name} ({rg.location})
          </option>
        ))}
      </Select>
      {error && (
        <Text color="red.500" fontSize="sm" mt={2}>
          {error}
        </Text>
      )}
      {!resourceGroupsLoading && resourceGroups.length === 0 && !error && (
        <Text color="gray.600" fontSize="sm" mt={2}>
          No resource groups found. Ensure you have the necessary permissions.
        </Text>
      )}
    </FormControl>
  );
}
