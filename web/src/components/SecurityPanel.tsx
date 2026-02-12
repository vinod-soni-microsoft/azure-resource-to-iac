import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  Icon,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Flex,
  useColorModeValue,
  Divider,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Code
} from '@chakra-ui/react';
import { FiShield, FiAlertCircle, FiAlertTriangle, FiInfo } from 'react-icons/fi';
import type { SecurityFinding } from '../types';

interface SecurityPanelProps {
  findings: SecurityFinding[];
}

const getSeverityColor = (severity: SecurityFinding['severity']) => {
  switch (severity) {
    case 'critical': return 'red';
    case 'high': return 'orange';
    case 'medium': return 'yellow';
    case 'low': return 'blue';
    default: return 'gray';
  }
};

const getSeverityIcon = (severity: SecurityFinding['severity']) => {
  switch (severity) {
    case 'critical':
    case 'high':
      return FiAlertCircle;
    case 'medium':
      return FiAlertTriangle;
    default:
      return FiInfo;
  }
};

export function SecurityPanel({ findings }: SecurityPanelProps) {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  if (findings.length === 0) {
    return (
      <Box
        p={6}
        borderRadius="lg"
        bg={bgColor}
        border="1px solid"
        borderColor={borderColor}
      >
        <Alert status="success" variant="subtle" borderRadius="md">
          <AlertIcon as={FiShield} />
          <Box>
            <AlertTitle>No Security Issues Detected</AlertTitle>
            <AlertDescription>
              Your infrastructure code passed all security checks!
            </AlertDescription>
          </Box>
        </Alert>
      </Box>
    );
  }

  const summary = {
    critical: findings.filter(f => f.severity === 'critical').length,
    high: findings.filter(f => f.severity === 'high').length,
    medium: findings.filter(f => f.severity === 'medium').length,
    low: findings.filter(f => f.severity === 'low').length,
    info: findings.filter(f => f.severity === 'info').length,
  };

  const groupedByCategory = findings.reduce((acc, finding) => {
    if (!acc[finding.category]) {
      acc[finding.category] = [];
    }
    acc[finding.category].push(finding);
    return acc;
  }, {} as Record<string, SecurityFinding[]>);

  return (
    <Box
      p={6}
      borderRadius="lg"
      bg={bgColor}
      border="1px solid"
      borderColor={borderColor}
    >
      <VStack align="stretch" spacing={4}>
        {/* Header */}
        <Flex align="center" justify="space-between">
          <HStack spacing={3}>
            <Box
              p={2}
              bg="red.50"
              borderRadius="lg"
              color="red.600"
            >
              <Icon as={FiShield} boxSize={5} />
            </Box>
            <Box>
              <Text fontWeight="700" fontSize="lg">Security Assessment Results</Text>
              <Text fontSize="sm" color="gray.500">
                {findings.length} issue{findings.length !== 1 ? 's' : ''} detected
              </Text>
            </Box>
          </HStack>

          {/* Summary Badges */}
          <HStack spacing={2}>
            {summary.critical > 0 && (
              <Badge colorScheme="red" fontSize="sm" px={2} py={1}>
                {summary.critical} Critical
              </Badge>
            )}
            {summary.high > 0 && (
              <Badge colorScheme="orange" fontSize="sm" px={2} py={1}>
                {summary.high} High
              </Badge>
            )}
            {summary.medium > 0 && (
              <Badge colorScheme="yellow" fontSize="sm" px={2} py={1}>
                {summary.medium} Medium
              </Badge>
            )}
            {summary.low > 0 && (
              <Badge colorScheme="blue" fontSize="sm" px={2} py={1}>
                {summary.low} Low
              </Badge>
            )}
          </HStack>
        </Flex>

        <Divider />

        {/* Findings by Category */}
        <Accordion allowMultiple defaultIndex={[0]}>
          {Object.entries(groupedByCategory).map(([category, categoryFindings]) => {
            const highestSeverity = categoryFindings.reduce((max, f) => {
              const severityOrder = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
              return severityOrder[f.severity] > severityOrder[max] ? f.severity : max;
            }, 'info' as SecurityFinding['severity']);

            return (
              <AccordionItem key={category} border="none">
                <AccordionButton
                  _expanded={{ bg: 'gray.50' }}
                  borderRadius="md"
                  mb={2}
                >
                  <Flex flex={1} align="center" justify="space-between">
                    <HStack spacing={3}>
                      <Icon
                        as={getSeverityIcon(highestSeverity)}
                        color={`${getSeverityColor(highestSeverity)}.500`}
                      />
                      <Text fontWeight="600">{category}</Text>
                      <Badge colorScheme={getSeverityColor(highestSeverity)}>
                        {categoryFindings.length}
                      </Badge>
                    </HStack>
                    <AccordionIcon />
                  </Flex>
                </AccordionButton>

                <AccordionPanel pb={4}>
                  <VStack align="stretch" spacing={3}>
                    {categoryFindings
                      .sort((a, b) => {
                        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
                        return severityOrder[b.severity] - severityOrder[a.severity];
                      })
                      .map((finding, idx) => (
                        <Box
                          key={idx}
                          p={4}
                          borderRadius="md"
                          bg={`${getSeverityColor(finding.severity)}.50`}
                          borderLeft="4px solid"
                          borderColor={`${getSeverityColor(finding.severity)}.500`}
                        >
                          <VStack align="stretch" spacing={2}>
                            <HStack justify="space-between">
                              <HStack spacing={2}>
                                <Badge colorScheme={getSeverityColor(finding.severity)}>
                                  {finding.severity.toUpperCase()}
                                </Badge>
                                <Code fontSize="xs" colorScheme="gray">
                                  {finding.file}:{finding.line}
                                </Code>
                              </HStack>
                              {finding.cweId && (
                                <Badge variant="outline" colorScheme="gray" fontSize="xs">
                                  {finding.cweId}
                                </Badge>
                              )}
                            </HStack>

                            <Box>
                              <Text fontWeight="600" fontSize="sm" color="gray.900">
                                🔍 {finding.issue}
                              </Text>
                            </Box>

                            <Box
                              p={3}
                              bg="white"
                              borderRadius="md"
                              borderLeft="2px solid"
                              borderColor="green.400"
                            >
                              <Text fontSize="sm" color="gray.700">
                                <Text as="span" fontWeight="600" color="green.600">
                                  💡 Recommendation:
                                </Text>{' '}
                                {finding.suggestion}
                              </Text>
                            </Box>
                          </VStack>
                        </Box>
                      ))}
                  </VStack>
                </AccordionPanel>
              </AccordionItem>
            );
          })}
        </Accordion>
      </VStack>
    </Box>
  );
}
