import { useEffect, useState } from 'react';
import {
  FormControl,
  FormLabel,
  Checkbox,
  CheckboxGroup,
  Stack,
  Box,
  Text,
  Spinner,
  Badge,
  HStack
} from '@chakra-ui/react';
import { apiClient } from '../api/client';
import { useAppStore } from '../store/appStore';

export function ResourceSelect() {
  const {
    selectedResourceGroup,
    resources,
    selectedResources,
    includeAllResources,
    resourcesLoading,
    setResources,
    setSelectedResources,
    toggleResource,
    setIncludeAllResources,
    setResourcesLoading
  } = useAppStore();

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedResourceGroup) {
      loadResources();
    } else {
      setResources([]);
    }
  }, [selectedResourceGroup]);

  const loadResources = async () => {
    if (!selectedResourceGroup) return;

    try {
      setResourcesLoading(true);
      setError(null);
      const data = await apiClient.getResources(selectedResourceGroup.name);
      setResources(data);
      
      // Auto-select all if includeAllResources is true
      if (includeAllResources) {
        setSelectedResources(data.map(r => r.id));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load resources');
      console.error('Failed to load resources:', err);
    } finally {
      setResourcesLoading(false);
    }
  };

  const handleAllResourcesChange = (checked: boolean) => {
    setIncludeAllResources(checked);
    if (checked) {
      setSelectedResources(resources.map(r => r.id));
    } else {
      setSelectedResources([]);
    }
  };

  if (!selectedResourceGroup) {
    return (
      <Box p={4} borderWidth={1} borderRadius="md" bg="gray.50">
        <Text color="gray.600">Please select a resource group first</Text>
      </Box>
    );
  }

  if (resourcesLoading) {
    return (
      <Box p={4} borderWidth={1} borderRadius="md" textAlign="center">
        <Spinner size="lg" />
        <Text mt={2}>Loading resources...</Text>
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={4} borderWidth={1} borderRadius="md" bg="red.50">
        <Text color="red.600">{error}</Text>
      </Box>
    );
  }

  if (resources.length === 0) {
    return (
      <Box p={4} borderWidth={1} borderRadius="md" bg="gray.50">
        <Text color="gray.600">No resources found in this resource group</Text>
      </Box>
    );
  }

  return (
    <FormControl>
      <FormLabel fontWeight="bold">
        Resources ({resources.length} available)
      </FormLabel>
      
      <Checkbox
        isChecked={includeAllResources}
        onChange={(e) => handleAllResourcesChange(e.target.checked)}
        mb={3}
        fontWeight="semibold"
      >
        Include all resources
      </Checkbox>

      {!includeAllResources && (
        <Box
          maxH="300px"
          overflowY="auto"
          borderWidth={1}
          borderRadius="md"
          p={3}
          bg="white"
        >
          <CheckboxGroup value={selectedResources}>
            <Stack spacing={2}>
              {resources.map((resource) => (
                <Checkbox
                  key={resource.id}
                  value={resource.id}
                  onChange={() => toggleResource(resource.id)}
                >
                  <HStack spacing={2}>
                    <Text fontSize="sm" fontWeight="medium">
                      {resource.name}
                    </Text>
                    <Badge colorScheme="blue" fontSize="xs">
                      {resource.type.split('/').pop()}
                    </Badge>
                    {resource.sku && (
                      <Badge colorScheme="green" fontSize="xs">
                        {resource.sku.name}
                      </Badge>
                    )}
                  </HStack>
                </Checkbox>
              ))}
            </Stack>
          </CheckboxGroup>
        </Box>
      )}

      <Text fontSize="sm" color="gray.600" mt={2}>
        {includeAllResources 
          ? `All ${resources.length} resources selected`
          : `${selectedResources.length} of ${resources.length} resources selected`
        }
      </Text>
    </FormControl>
  );
}
