import { useIsAuthenticated } from '@azure/msal-react';
import {
  Container,
  VStack,
  Box,
  Heading,
  Text,
  Button,
  SimpleGrid,
  Icon,
  Flex,
  Badge,
  useColorModeValue
} from '@chakra-ui/react';
import { useMsal } from '@azure/msal-react';
import { FiCode, FiLock, FiCpu, FiPackage, FiCheckCircle, FiZap } from 'react-icons/fi';
import { Header } from '../components/Header';
import { ResourceGroupSelect } from '../components/ResourceGroupSelect';
import { ResourceSelect } from '../components/ResourceSelect';
import { ActionBar } from '../components/ActionBar';
import { PreviewTabs } from '../components/PreviewTabs';
import { DiagnosticsPanel } from '../components/DiagnosticsPanel';
import { SecurityPanel } from '../components/SecurityPanel';
import { useAppStore } from '../store/appStore';
import { loginRequest } from '../lib/authConfig';

function FeatureCard({ icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <Box
      p={6}
      bg="white"
      borderRadius="xl"
      boxShadow="sm"
      border="1px solid"
      borderColor="gray.100"
      transition="all 0.3s"
      _hover={{
        boxShadow: 'lg',
        borderColor: 'blue.200',
        transform: 'translateY(-2px)'
      }}
    >
      <Flex align="center" mb={3}>
        <Box
          p={2}
          bg="blue.50"
          borderRadius="lg"
          color="blue.600"
          mr={3}
        >
          <Icon as={icon} boxSize={6} />
        </Box>
        <Heading size="sm">{title}</Heading>
      </Flex>
      <Text fontSize="sm" color="gray.600">
        {description}
      </Text>
    </Box>
  );
}

function UnauthenticatedView() {
  const { instance } = useMsal();

  const handleLogin = () => {
    instance.loginRedirect(loginRequest);
  };

  return (
    <Box minH="calc(100vh - 80px)" bg="linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
      <Container maxW="container.xl" py={20}>
        <VStack spacing={12} textAlign="center">
          {/* Hero Section */}
          <VStack spacing={6} maxW="3xl">
            <Badge colorScheme="purple" fontSize="sm" px={3} py={1} borderRadius="full">
              Enterprise Infrastructure as Code
            </Badge>
            <Heading 
              size="3xl" 
              color="white"
              fontWeight="800"
              lineHeight="1.2"
            >
              Azure Modular IaC Generator
            </Heading>
            <Text fontSize="xl" color="whiteAlpha.900" fontWeight="500">
              Reverse-engineer your Azure resources into production-ready Bicep or Terraform code with enterprise-grade features
            </Text>
            <Button
              colorScheme="whiteAlpha"
              bg="white"
              color="purple.600"
              size="lg"
              fontSize="md"
              px={8}
              py={6}
              onClick={handleLogin}
              _hover={{ transform: 'translateY(-2px)', boxShadow: 'xl' }}
              transition="all 0.3s"
              leftIcon={<Icon as={FiZap} />}
            >
              Sign in with Microsoft
            </Button>
          </VStack>

          {/* Features Grid */}
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6} w="full" mt={8}>
            <FeatureCard
              icon={FiCode}
              title="Dual IaC Format Support"
              description="Generate clean, modular Bicep or Terraform code from existing Azure resources with intelligent parameterization"
            />
            <FeatureCard
              icon={FiLock}
              title="Complete Governance"
              description="Includes RBAC assignments, Azure Policies, resource locks, and diagnostic settings in your IaC"
            />
            <FeatureCard
              icon={FiCpu}
              title="AI-Powered Optimization"
              description="Azure OpenAI gap-fixer automatically cleans and optimizes your generated code for best practices"
            />
            <FeatureCard
              icon={FiPackage}
              title="Ready-to-Deploy"
              description="Download complete ZIP packages with all modules, parameters/variables, and deployment scripts"
            />
            <FeatureCard
              icon={FiCheckCircle}
              title="Enterprise Quality"
              description="Production-grade code with proper naming conventions, tagging, and Azure best practices"
            />
            <FeatureCard
              icon={FiZap}
              title="Instant Generation"
              description="Fast processing with real-time preview of generated IaC code, parameters, and more"
            />
          </SimpleGrid>
        </VStack>
      </Container>
    </Box>
  );
}

export function Home() {
  const isAuthenticated = useIsAuthenticated();
  const bgColor = useColorModeValue('gray.50', 'gray.900');
  const cardBg = useColorModeValue('white', 'gray.800');
  const { generationResult } = useAppStore();

  if (!isAuthenticated) {
    return (
      <>
        <Header />
        <UnauthenticatedView />
      </>
    );
  }

  return (
    <Box minH="100vh" bg={bgColor}>
      <Header />

      <Container maxW="container.xl" py={8}>
        <VStack spacing={8} align="stretch">
          {/* Page Header */}
          <Box>
            <Flex align="center" justify="space-between" mb={2}>
              <Heading size="xl" fontWeight="700" bgGradient="linear(to-r, blue.600, purple.600)" bgClip="text">
                Generate Modular IaC
              </Heading>
              <Badge colorScheme="green" fontSize="sm" px={3} py={1} borderRadius="full">
                Production Ready
              </Badge>
            </Flex>
            <Text color="gray.600" fontSize="lg">
              Select resources and generate enterprise-grade Infrastructure as Code
            </Text>
          </Box>

          {/* Resource Selection Card */}
          <Box
            p={8}
            borderRadius="xl"
            bg={cardBg}
            shadow="lg"
            border="1px solid"
            borderColor="gray.100"
          >
            <VStack spacing={6} align="stretch">
              <Flex align="center" mb={2}>
                <Box
                  p={2}
                  bg="blue.50"
                  borderRadius="lg"
                  color="blue.600"
                  mr={3}
                >
                  <Icon as={FiCode} boxSize={5} />
                </Box>
                <Heading size="md" fontWeight="600">Resource Selection</Heading>
              </Flex>
              <ResourceGroupSelect />
              <ResourceSelect />
            </VStack>
          </Box>

          {/* Action Bar */}
          <ActionBar />

          {/* Diagnostics */}
          <DiagnosticsPanel />

          {/* Security Findings */}
          {generationResult?.securityFindings && generationResult.securityFindings.length > 0 && (
            <Box>
              <Flex align="center" mb={4}>
                <Box
                  p={2}
                  bg="red.50"
                  borderRadius="lg"
                  color="red.600"
                  mr={3}
                >
                  <Icon as={FiLock} boxSize={5} />
                </Box>
                <Heading size="md" fontWeight="600">Security Assessment</Heading>
              </Flex>
              <SecurityPanel findings={generationResult.securityFindings} />
            </Box>
          )}

          {/* Preview Section */}
          <Box>
            <Flex align="center" mb={4}>
              <Box
                p={2}
                bg="purple.50"
                borderRadius="lg"
                color="purple.600"
                mr={3}
              >
                <Icon as={FiPackage} boxSize={5} />
              </Box>
              <Heading size="md" fontWeight="600">Code Preview</Heading>
            </Flex>
            <PreviewTabs />
          </Box>
        </VStack>
      </Container>
    </Box>
  );
}
