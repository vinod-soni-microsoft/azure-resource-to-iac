import {
  Box,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Code,
  Text,
  Badge,
  HStack,
  VStack,
  Tooltip,
  Icon,
  Flex
} from '@chakra-ui/react';
import { FiAlertTriangle, FiAlertCircle, FiInfo } from 'react-icons/fi';
import { useAppStore } from '../store/appStore';
import type { SecurityFinding } from '../types';

const getSeverityColor = (severity: SecurityFinding['severity']) => {
  switch (severity) {
    case 'critical': return 'red.600';
    case 'high': return 'orange.600';
    case 'medium': return 'yellow.600';
    case 'low': return 'blue.600';
    default: return 'gray.600';
  }
};

const getSeverityBg = (severity: SecurityFinding['severity']) => {
  switch (severity) {
    case 'critical': return 'red.50';
    case 'high': return 'orange.50';
    case 'medium': return 'yellow.50';
    case 'low': return 'blue.50';
    default: return 'gray.50';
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

export function PreviewTabs() {
  const { generationResult } = useAppStore();

  if (!generationResult) {
    return (
      <Box p={8} borderWidth={1} borderRadius="md" bg="gray.50" textAlign="center">
        <Text color="gray.600">
          Generate IaC code to see preview here
        </Text>
      </Box>
    );
  }

  const fileEntries = Object.entries(generationResult.files);
  const securityFindings = generationResult.securityFindings || [];
  
  // Sort files: main files first (main.bicep or main.tf), then modules, then others
  const sortedFiles = fileEntries.sort(([a], [b]) => {
    if (a === 'main.bicep' || a === 'main.tf') return -1;
    if (b === 'main.bicep' || b === 'main.tf') return 1;
    if (a.startsWith('modules/') && !b.startsWith('modules/')) return -1;
    if (!a.startsWith('modules/') && b.startsWith('modules/')) return 1;
    return a.localeCompare(b);
  });

  const renderCodeWithHighlights = (filename: string, content: string) => {
    const fileFindings = securityFindings.filter(f => f.file === filename);
    
    if (fileFindings.length === 0) {
      return (
        <Code
          display="block"
          whiteSpace="pre"
          bg="transparent"
          color="inherit"
          p={0}
        >
          {content}
        </Code>
      );
    }

    const lines = content.split('\n');
    const findingsByLine = new Map<number, SecurityFinding[]>();
    
    fileFindings.forEach(finding => {
      const existing = findingsByLine.get(finding.line) || [];
      findingsByLine.set(finding.line, [...existing, finding]);
    });

    return (
      <VStack align="stretch" spacing={0}>
        {lines.map((line, index) => {
          const lineNum = index + 1;
          const findings = findingsByLine.get(lineNum);
          const hasCriticalOrHigh = findings?.some(f => f.severity === 'critical' || f.severity === 'high');
          
          return (
            <Box key={lineNum}>
              <Flex
                bg={findings ? getSeverityBg(findings[0].severity) : 'transparent'}
                borderLeft={findings ? `4px solid` : 'none'}
                borderColor={findings ? getSeverityColor(findings[0].severity) : 'transparent'}
                _hover={{ bg: findings ? getSeverityBg(findings[0].severity) : 'gray.800' }}
                position="relative"
              >
                <Text
                  as="span"
                  color="gray.600"
                  userSelect="none"
                  minW="50px"
                  textAlign="right"
                  pr={3}
                  fontSize="xs"
                  fontFamily="mono"
                >
                  {lineNum}
                </Text>
                <Code
                  display="inline"
                  whiteSpace="pre"
                  bg="transparent"
                  color={findings ? (hasCriticalOrHigh ? 'red.700' : 'orange.700') : 'gray.100'}
                  fontWeight={findings ? 'semibold' : 'normal'}
                  p={0}
                  flex={1}
                >
                  {line}
                </Code>
                {findings && (
                  <Tooltip
                    label={
                      <VStack align="start" spacing={2}>
                        {findings.map((f, idx) => (
                          <Box key={idx}>
                            <Text fontWeight="bold" color={getSeverityColor(f.severity)}>
                              {f.severity.toUpperCase()}: {f.category}
                            </Text>
                            <Text fontSize="sm">{f.issue}</Text>
                            <Text fontSize="xs" color="gray.300" mt={1}>
                              💡 {f.suggestion}
                            </Text>
                            {f.cweId && (
                              <Text fontSize="xs" color="gray.400" mt={1}>
                                {f.cweId}
                              </Text>
                            )}
                          </Box>
                        ))}
                      </VStack>
                    }
                    placement="right"
                    hasArrow
                  >
                    <Flex
                      position="absolute"
                      right={2}
                      top="50%"
                      transform="translateY(-50%)"
                      align="center"
                      gap={1}
                    >
                      <Icon
                        as={getSeverityIcon(findings[0].severity)}
                        color={getSeverityColor(findings[0].severity)}
                        boxSize={4}
                      />
                      <Badge
                        colorScheme={findings[0].severity === 'critical' ? 'red' : findings[0].severity === 'high' ? 'orange' : 'yellow'}
                        fontSize="xs"
                      >
                        {findings[0].severity}
                      </Badge>
                    </Flex>
                  </Tooltip>
                )}
              </Flex>
            </Box>
          );
        })}
      </VStack>
    );
  };

  return (
    <Box borderWidth={1} borderRadius="md" bg="white" overflow="hidden">
      <Tabs size="sm" variant="enclosed" colorScheme="blue">
        <TabList overflowX="auto" flexWrap="nowrap">
          {sortedFiles.map(([filename]) => {
            const fileSecurityCount = securityFindings.filter(f => f.file === filename).length;
            const hasCritical = securityFindings.some(f => f.file === filename && (f.severity === 'critical' || f.severity === 'high'));
            
            return (
              <Tab key={filename} whiteSpace="nowrap">
                <HStack spacing={2}>
                  <Text>{filename.split('/').pop()}</Text>
                  {filename.endsWith('.bicep') && (
                    <Badge colorScheme="blue" fontSize="xs">bicep</Badge>
                  )}
                  {filename.endsWith('.tf') && (
                    <Badge colorScheme="purple" fontSize="xs">terraform</Badge>
                  )}
                  {filename.endsWith('.tfvars') && (
                    <Badge colorScheme="purple" fontSize="xs">tfvars</Badge>
                  )}
                  {filename.endsWith('.json') && (
                    <Badge colorScheme="green" fontSize="xs">json</Badge>
                  )}
                  {filename.endsWith('.md') && (
                    <Badge colorScheme="gray" fontSize="xs">md</Badge>
                  )}
                  {filename.endsWith('.bicepparam') && (
                    <Badge colorScheme="cyan" fontSize="xs">bicepparam</Badge>
                  )}
                  {fileSecurityCount > 0 && (
                    <Badge colorScheme={hasCritical ? 'red' : 'orange'} fontSize="xs">
                      🔒 {fileSecurityCount}
                    </Badge>
                  )}
                </HStack>
              </Tab>
            );
          })}
        </TabList>

        <TabPanels>
          {sortedFiles.map(([filename, content]) => (
            <TabPanel key={filename} p={0}>
              <Box
                maxH="600px"
                overflowY="auto"
                bg="gray.900"
                color="gray.100"
                p={4}
                fontFamily="mono"
                fontSize="sm"
              >
                {renderCodeWithHighlights(filename, content)}
              </Box>
            </TabPanel>
          ))}
        </TabPanels>
      </Tabs>
    </Box>
  );
}
