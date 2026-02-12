// Type definitions for API responses

export enum IaCFormat {
  Bicep = 'bicep',
  Terraform = 'terraform'
}

export interface ResourceGroupSummary {
  id: string;
  name: string;
  location: string;
  tags?: Record<string, string>;
  managedBy?: string;
}

export interface AzureResourceSummary {
  id: string;
  name: string;
  type: string;
  kind?: string;
  location: string;
  tags?: Record<string, string>;
  sku?: {
    name?: string;
    tier?: string;
  };
}

export interface GenerationRequest {
  rgName: string;
  resourceIds?: string[];
  includeAllResources?: boolean;
  format?: IaCFormat;
  iacType?: 'bicep' | 'terraform'; // Simpler alternative to format
  modularize?: boolean;
  includeRbac?: boolean;
  includePolicy?: boolean;
  includeLocks?: boolean;
  includeDiagnostics?: boolean;
  parameterize?: boolean;
  runGapFixer?: boolean;
}

export interface GenerationDiagnostic {
  level: 'info' | 'warning' | 'error';
  message: string;
  resource?: string;
  details?: string;
}

export interface SecurityFinding {
  file: string;
  line: number;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: string;
  issue: string;
  suggestion: string;
  cweId?: string;
}

export interface GenerationResponse {
  sessionId: string;
  files: Record<string, string>;
  diagnostics: GenerationDiagnostic[];
  securityFindings?: SecurityFinding[];
}
