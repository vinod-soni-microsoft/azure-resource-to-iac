import { useMsal } from '@azure/msal-react';
import {
  Box,
  Button,
  Flex,
  Heading,
  Avatar,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Text,
  HStack,
  Icon,
  Badge,
  useColorModeValue
} from '@chakra-ui/react';
import { FiLogOut, FiUser, FiCode } from 'react-icons/fi';
import { loginRequest } from '../lib/authConfig';

export function Header() {
  const { instance, accounts } = useMsal();
  const account = accounts[0];
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  const handleLogin = () => {
    instance.loginRedirect(loginRequest);
  };

  const handleLogout = () => {
    instance.logoutRedirect();
  };

  return (
    <Box
      bg={bgColor}
      borderBottom="1px solid"
      borderColor={borderColor}
      px={8}
      py={4}
      boxShadow="sm"
      position="sticky"
      top={0}
      zIndex={10}
      backdropFilter="blur(10px)"
    >
      <Flex justify="space-between" align="center">
        <HStack spacing={4}>
          <Flex
            align="center"
            justify="center"
            w={10}
            h={10}
            bg="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
            borderRadius="lg"
            color="white"
          >
            <Icon as={FiCode} boxSize={5} />
          </Flex>
          <Box>
            <Heading size="md" fontWeight="700" bgGradient="linear(to-r, blue.600, purple.600)" bgClip="text">
              Azure Modular IaC Generator
            </Heading>
            <Text fontSize="xs" color="gray.500" fontWeight="500">
              Bicep & Terraform | Enterprise Platform
            </Text>
          </Box>
          <Badge colorScheme="purple" fontSize="xs" px={2} py={0.5} borderRadius="md">
            v1.0
          </Badge>
        </HStack>

        {account ? (
          <Menu>
            <MenuButton
              as={Button}
              variant="ghost"
              rightIcon={<Avatar size="sm" name={account.name || account.username} bg="purple.500" />}
              _hover={{ bg: 'gray.100' }}
            >
              <Text fontSize="sm" fontWeight="600" color="gray.700">
                {account.name || account.username}
              </Text>
            </MenuButton>
            <MenuList shadow="lg" borderRadius="lg">
              <MenuItem icon={<Icon as={FiUser} />} closeOnSelect={false}>
                <Box>
                  <Text fontWeight="600" fontSize="sm">{account.name}</Text>
                  <Text fontSize="xs" color="gray.500">
                    {account.username}
                  </Text>
                </Box>
              </MenuItem>
              <MenuItem
                icon={<Icon as={FiLogOut} />}
                onClick={handleLogout}
                color="red.500"
                _hover={{ bg: 'red.50' }}
              >
                Sign Out
              </MenuItem>
            </MenuList>
          </Menu>
        ) : (
          <Button
            colorScheme="purple"
            size="sm"
            onClick={handleLogin}
            leftIcon={<Icon as={FiUser} />}
            shadow="sm"
          >
            Sign In
          </Button>
        )}
      </Flex>
    </Box>
  );
}
