import {
  Box,
  VStack,
  HStack,
  Text,
  Icon,
  Badge,
  Collapse,
  useDisclosure
} from '@chakra-ui/react';
import { FiInfo, FiAlertTriangle, FiXCircle, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { useAppStore } from '../store/appStore';
import type { GenerationDiagnostic } from '../types';

function DiagnosticItem({ diagnostic }: { diagnostic: GenerationDiagnostic }) {
  const { isOpen, onToggle } = useDisclosure();
  
  const getIcon = () => {
    switch (diagnostic.level) {
      case 'info':
        return FiInfo;
      case 'warning':
        return FiAlertTriangle;
      case 'error':
        return FiXCircle;
    }
  };

  const getColor = () => {
    switch (diagnostic.level) {
      case 'info':
        return 'blue';
      case 'warning':
        return 'orange';
      case 'error':
        return 'red';
    }
  };

  const icon = getIcon();
  const color = getColor();

  return (
    <Box
      p={3}
      borderWidth={1}
      borderRadius="md"
      borderColor={`${color}.200`}
      bg={`${color}.50`}
    >
      <HStack justify="space-between" align="start">
        <HStack spacing={2} flex={1}>
          <Icon as={icon} color={`${color}.500`} />
          <VStack align="start" spacing={0} flex={1}>
            <HStack>
              <Badge colorScheme={color}>{diagnostic.level.toUpperCase()}</Badge>
              {diagnostic.resource && (
                <Text fontSize="xs" color="gray.600">{diagnostic.resource}</Text>
              )}
            </HStack>
            <Text fontSize="sm">{diagnostic.message}</Text>
          </VStack>
        </HStack>
        
        {diagnostic.details && (
          <Icon
            as={isOpen ? FiChevronUp : FiChevronDown}
            cursor="pointer"
            onClick={onToggle}
          />
        )}
      </HStack>

      {diagnostic.details && (
        <Collapse in={isOpen} animateOpacity>
          <Box mt={2} p={2} bg="white" borderRadius="md" fontSize="sm">
            <Text fontFamily="mono" whiteSpace="pre-wrap">
              {diagnostic.details}
            </Text>
          </Box>
        </Collapse>
      )}
    </Box>
  );
}

export function DiagnosticsPanel() {
  const { generationResult, generationError } = useAppStore();

  if (generationError) {
    return (
      <Box p={4} borderWidth={1} borderRadius="md" bg="red.50" borderColor="red.200">
        <HStack spacing={2}>
          <Icon as={FiXCircle} color="red.500" />
          <Text fontWeight="bold" color="red.700">Generation Error</Text>
        </HStack>
        <Text mt={2} fontSize="sm" color="red.600">{generationError}</Text>
      </Box>
    );
  }

  if (!generationResult) {
    return null;
  }

  const diagnostics = generationResult.diagnostics || [];
  
  if (diagnostics.length === 0) {
    return (
      <Box p={4} borderWidth={1} borderRadius="md" bg="green.50" borderColor="green.200">
        <HStack spacing={2}>
          <Icon as={FiInfo} color="green.500" />
          <Text fontWeight="bold" color="green.700">
            Generation completed successfully with no issues
          </Text>
        </HStack>
      </Box>
    );
  }

  const infoCount = diagnostics.filter(d => d.level === 'info').length;
  const warningCount = diagnostics.filter(d => d.level === 'warning').length;
  const errorCount = diagnostics.filter(d => d.level === 'error').length;

  return (
    <Box borderWidth={1} borderRadius="md" p={4} bg="white">
      <HStack justify="space-between" mb={4}>
        <Text fontWeight="bold" fontSize="lg">Generation Diagnostics</Text>
        <HStack spacing={2}>
          {infoCount > 0 && <Badge colorScheme="blue">{infoCount} Info</Badge>}
          {warningCount > 0 && <Badge colorScheme="orange">{warningCount} Warning</Badge>}
          {errorCount > 0 && <Badge colorScheme="red">{errorCount} Error</Badge>}
        </HStack>
      </HStack>

      <VStack spacing={2} align="stretch" maxH="300px" overflowY="auto">
        {diagnostics.map((diagnostic, index) => (
          <DiagnosticItem key={index} diagnostic={diagnostic} />
        ))}
      </VStack>
    </Box>
  );
}
