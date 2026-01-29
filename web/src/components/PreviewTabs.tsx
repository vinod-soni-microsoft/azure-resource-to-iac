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
  HStack
} from '@chakra-ui/react';
import { useAppStore } from '../store/appStore';

export function PreviewTabs() {
  const { generationResult } = useAppStore();

  if (!generationResult) {
    return (
      <Box p={8} borderWidth={1} borderRadius="md" bg="gray.50" textAlign="center">
        <Text color="gray.600">
          Generate Bicep code to see preview here
        </Text>
      </Box>
    );
  }

  const fileEntries = Object.entries(generationResult.files);
  
  // Sort files: main.bicep first, then modules, then others
  const sortedFiles = fileEntries.sort(([a], [b]) => {
    if (a === 'main.bicep') return -1;
    if (b === 'main.bicep') return 1;
    if (a.startsWith('modules/') && !b.startsWith('modules/')) return -1;
    if (!a.startsWith('modules/') && b.startsWith('modules/')) return 1;
    return a.localeCompare(b);
  });

  return (
    <Box borderWidth={1} borderRadius="md" bg="white" overflow="hidden">
      <Tabs size="sm" variant="enclosed" colorScheme="blue">
        <TabList overflowX="auto" flexWrap="nowrap">
          {sortedFiles.map(([filename]) => (
            <Tab key={filename} whiteSpace="nowrap">
              <HStack spacing={2}>
                <Text>{filename.split('/').pop()}</Text>
                {filename.endsWith('.bicep') && (
                  <Badge colorScheme="blue" fontSize="xs">bicep</Badge>
                )}
                {filename.endsWith('.json') && (
                  <Badge colorScheme="green" fontSize="xs">json</Badge>
                )}
                {filename.endsWith('.md') && (
                  <Badge colorScheme="purple" fontSize="xs">md</Badge>
                )}
              </HStack>
            </Tab>
          ))}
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
                <Code
                  display="block"
                  whiteSpace="pre"
                  bg="transparent"
                  color="inherit"
                  p={0}
                >
                  {content}
                </Code>
              </Box>
            </TabPanel>
          ))}
        </TabPanels>
      </Tabs>
    </Box>
  );
}
