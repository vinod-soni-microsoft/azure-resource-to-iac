import {
  Box,
  Button,
  ButtonGroup,
  HStack,
  VStack,
  Switch,
  FormControl,
  FormLabel,
  Text,
  Tooltip,
  Icon,
  Flex,
  useColorModeValue,
  Divider
} from '@chakra-ui/react';
import { FiDownload, FiPlay, FiSettings, FiZap } from 'react-icons/fi';
import { apiClient } from '../api/client';
import { useAppStore } from '../store/appStore';

export function ActionBar() {
  const {
    selectedResourceGroup,
    selectedResources,
    includeAllResources,
    generationOptions,
    generationLoading,
    generationResult,
    updateGenerationOptions,
    setGenerationLoading,
    setGenerationResult,
    setGenerationError
  } = useAppStore();

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.100', 'gray.700');

  const canGenerate = selectedResourceGroup && (includeAllResources || selectedResources.length > 0);

  const handleGenerate = async () => {
    if (!selectedResourceGroup) return;

    try {
      setGenerationLoading(true);
      setGenerationError(null);

      const request = {
        rgName: selectedResourceGroup.name,
        resourceIds: includeAllResources ? undefined : selectedResources,
        includeAllResources,
        ...generationOptions
      };

      const result = await apiClient.generateBicep(request);
      setGenerationResult(result);
    } catch (err: any) {
      setGenerationError(err.message || 'Generation failed');
      console.error('Generation failed:', err);
    } finally {
      setGenerationLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!generationResult) return;

    try {
      const blob = await apiClient.downloadZip(generationResult.sessionId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bicep-${selectedResourceGroup?.name}-${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
    }
  };

  return (
    <Box
      p={8}
      borderRadius="xl"
      bg={bgColor}
      shadow="lg"
      border="1px solid"
      borderColor={borderColor}
    >
      <VStack spacing={6} align="stretch">
        <Flex align="center">
          <Box
            p={2}
            bg="green.50"
            borderRadius="lg"
            color="green.600"
            mr={3}
          >
            <Icon as={FiSettings} boxSize={5} />
          </Box>
          <Box>
            <Text fontWeight="600" fontSize="lg">Generation Configuration</Text>
            <Text fontSize="sm" color="gray.500">Customize your Bicep output settings</Text>
          </Box>
        </Flex>

        <Divider />

        {/* Options Grid */}
        <Box
          display="grid"
          gridTemplateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }}
          gap={4}
        >
          <FormControl
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            p={3}
            borderRadius="lg"
            bg="gray.50"
            _hover={{ bg: 'blue.50' }}
            transition="all 0.2s"
          >
            <FormLabel mb={0} fontSize="sm" fontWeight="600" cursor="pointer">
              Modularize
            </FormLabel>
            <Switch
              isChecked={generationOptions.modularize}
              onChange={(e) => updateGenerationOptions({ modularize: e.target.checked })}
              colorScheme="blue"
            />
          </FormControl>

          <FormControl
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            p={3}
            borderRadius="lg"
            bg="gray.50"
            _hover={{ bg: 'blue.50' }}
            transition="all 0.2s"
          >
            <FormLabel mb={0} fontSize="sm" fontWeight="600" cursor="pointer">
              Include RBAC
            </FormLabel>
            <Switch
              isChecked={generationOptions.includeRbac}
              onChange={(e) => updateGenerationOptions({ includeRbac: e.target.checked })}
              colorScheme="blue"
            />
          </FormControl>

          <FormControl
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            p={3}
            borderRadius="lg"
            bg="gray.50"
            _hover={{ bg: 'blue.50' }}
            transition="all 0.2s"
          >
            <FormLabel mb={0} fontSize="sm" fontWeight="600" cursor="pointer">
              Include Policy
            </FormLabel>
            <Switch
              isChecked={generationOptions.includePolicy}
              onChange={(e) => updateGenerationOptions({ includePolicy: e.target.checked })}
              colorScheme="blue"
            />
          </FormControl>

          <FormControl
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            p={3}
            borderRadius="lg"
            bg="gray.50"
            _hover={{ bg: 'blue.50' }}
            transition="all 0.2s"
          >
            <FormLabel mb={0} fontSize="sm" fontWeight="600" cursor="pointer">
              Include Locks
            </FormLabel>
            <Switch
              isChecked={generationOptions.includeLocks}
              onChange={(e) => updateGenerationOptions({ includeLocks: e.target.checked })}
              colorScheme="blue"
            />
          </FormControl>

          <FormControl
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            p={3}
            borderRadius="lg"
            bg="gray.50"
            _hover={{ bg: 'blue.50' }}
            transition="all 0.2s"
          >
            <FormLabel mb={0} fontSize="sm" fontWeight="600" cursor="pointer">
              Include Diagnostics
            </FormLabel>
            <Switch
              isChecked={generationOptions.includeDiagnostics}
              onChange={(e) => updateGenerationOptions({ includeDiagnostics: e.target.checked })}
              colorScheme="blue"
            />
          </FormControl>

          <FormControl
            display="flex"
            alignItems="center"
            justifyContent="space-between"
            p={3}
            borderRadius="lg"
            bg="gray.50"
            _hover={{ bg: 'blue.50' }}
            transition="all 0.2s"
          >
            <FormLabel mb={0} fontSize="sm" fontWeight="600" cursor="pointer">
              Parameterize
            </FormLabel>
            <Switch
              isChecked={generationOptions.parameterize}
              onChange={(e) => updateGenerationOptions({ parameterize: e.target.checked })}
              colorScheme="blue"
            />
          </FormControl>

          <Tooltip
            label="Use Azure OpenAI to clean and optimize generated code"
            fontSize="sm"
            hasArrow
            placement="top"
          >
            <FormControl
              display="flex"
              alignItems="center"
              justifyContent="space-between"
              p={3}
              borderRadius="lg"
              bg="purple.50"
              _hover={{ bg: 'purple.100' }}
              transition="all 0.2s"
              border="2px solid"
              borderColor="purple.200"
            >
              <HStack spacing={2}>
                <Icon as={FiZap} color="purple.600" />
                <FormLabel mb={0} fontSize="sm" fontWeight="600" cursor="pointer" color="purple.700">
                  AI Gap-Fixer
                </FormLabel>
              </HStack>
              <Switch
                isChecked={generationOptions.runGapFixer}
                onChange={(e) => updateGenerationOptions({ runGapFixer: e.target.checked })}
                colorScheme="purple"
                size="lg"
              />
            </FormControl>
          </Tooltip>
        </Box>

        <Divider />

        {/* Action Buttons */}
        <HStack spacing={4}>
          <Button
            leftIcon={<Icon as={FiPlay} />}
            colorScheme="blue"
            size="lg"
            onClick={handleGenerate}
            isLoading={generationLoading}
            loadingText="Generating..."
            isDisabled={!canGenerate}
            flex={1}
            h={14}
            fontSize="md"
            fontWeight="600"
            _hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
            transition="all 0.2s"
          >
            Generate Modular Bicep
          </Button>

          <Button
            leftIcon={<Icon as={FiDownload} />}
            colorScheme="green"
            size="lg"
            onClick={handleDownload}
            isDisabled={!generationResult}
            h={14}
            fontSize="md"
            fontWeight="600"
            _hover={{ transform: 'translateY(-2px)', boxShadow: 'lg' }}
            transition="all 0.2s"
          >
            Download ZIP
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
}
