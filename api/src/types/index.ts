import { z } from 'zod';

// IaC Format
export enum IaCFormat {
  Bicep = 'bicep',
  Terraform = 'terraform'
}

// Resource Group
export const ResourceGroupSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  location: z.string(),
  tags: z.record(z.string()).optional(),
  managedBy: z.string().optional()
});

export type ResourceGroupSummary = z.infer<typeof ResourceGroupSummarySchema>;

// Azure Resource
export const AzureResourceSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  kind: z.string().optional(),
  location: z.string(),
  tags: z.record(z.string()).optional(),
  sku: z.object({
    name: z.string().optional(),
    tier: z.string().optional()
  }).optional()
});

export type AzureResourceSummary = z.infer<typeof AzureResourceSummarySchema>;

// Generation Request
export const GenerationRequestSchema = z.object({
  rgName: z.string().min(1),
  resourceIds: z.array(z.string()).optional(),
  includeAllResources: z.boolean().default(false),
  format: z.nativeEnum(IaCFormat).default(IaCFormat.Bicep),
  iacType: z.enum(['bicep', 'terraform']).default('bicep'), // Alternative to format for simplicity
  modularize: z.boolean().default(true),
  includeRbac: z.boolean().default(true),
  includePolicy: z.boolean().default(true),
  includeLocks: z.boolean().default(true),
  includeDiagnostics: z.boolean().default(true),
  parameterize: z.boolean().default(true),
  runGapFixer: z.boolean().default(false),
  runSecurityAssessment: z.boolean().default(false)
});

export type GenerationRequest = z.infer<typeof GenerationRequestSchema>;

// Generation Diagnostic
export interface GenerationDiagnostic {
  level: 'info' | 'warning' | 'error';
  message: string;
  resource?: string;
  details?: string;
}

// Security Finding
export interface SecurityFinding {
  file: string;
  line: number;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: string;
  issue: string;
  suggestion: string;
  cweId?: string;
}

// Generation Response
export interface GenerationResponse {
  sessionId: string;
  files: Record<string, string>;
  diagnostics: GenerationDiagnostic[];
  securityFindings?: SecurityFinding[];
}

// Module Category
export enum ModuleCategory {
  Networking = 'networking',
  Compute = 'compute',
  Storage = 'storage',
  Databases = 'databases',
  App = 'app',
  Containers = 'containers',
  DataAnalytics = 'data_analytics',
  Identity = 'identity',
  RBAC = 'rbac',
  Policy = 'policy',
  Locks = 'locks',
  Diagnostics = 'diagnostics',
  Misc = 'misc'
}

// Module Mapping Configuration
export interface ModuleMappingConfig {
  [key: string]: ModuleCategory;
}

// Session Data
export interface SessionData {
  id: string;
  files: Record<string, string>;
  createdAt: Date;
  request: GenerationRequest;
}

// ARM Template Export Options
export interface ExportTemplateOptions {
  resources?: string[];
  options?: {
    includeParameterDefaultValue?: boolean;
    skipResourceNameParameterization?: boolean;
  };
}

// Role Assignment
export interface RoleAssignmentInfo {
  id: string;
  name: string;
  type: string;
  scope: string;
  roleDefinitionId: string;
  principalId: string;
  principalType?: string;
}

// Policy Assignment
export interface PolicyAssignmentInfo {
  id: string;
  name: string;
  type: string;
  scope: string;
  policyDefinitionId?: string;
  parameters?: Record<string, unknown>;
}

// Resource Lock
export interface ResourceLockInfo {
  id: string;
  name: string;
  level: 'CanNotDelete' | 'ReadOnly';
  notes?: string;
  scope: string;
}

// Diagnostic Settings
export interface DiagnosticSettingsInfo {
  id: string;
  name: string;
  resourceId: string;
  workspaceId?: string;
  storageAccountId?: string;
  eventHubAuthorizationRuleId?: string;
  logs?: Array<{
    category?: string;
    enabled: boolean;
  }>;
  metrics?: Array<{
    category?: string;
    enabled: boolean;
  }>;
}

// User Context
export interface UserContext {
  userId: string;
  tenantId: string;
  token: string;
}
