import { OpenAIClient } from '@azure/openai';
import { AzureCliCredential } from '@azure/identity';
import logger from '../lib/logger.js';

const endpoint = process.env.AZURE_OPENAI_ENDPOINT!;
const deployment = process.env.AZURE_OPENAI_DEPLOYMENT!;

export interface SecurityFinding {
  file: string;
  line: number;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: string;
  issue: string;
  suggestion: string;
  cweId?: string;
}

export interface SecurityAssessmentResult {
  findings: SecurityFinding[];
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
}

export class SecurityAssessmentService {
  private credential = new AzureCliCredential();

  /**
   * Analyzes IaC code for security vulnerabilities and misconfigurations
   */
  async assessSecurity(
    files: Record<string, string>,
    iacType: 'bicep' | 'terraform'
  ): Promise<SecurityAssessmentResult> {
    logger.info({ iacType, fileCount: Object.keys(files).length }, 'Starting security assessment');

    const findings: SecurityFinding[] = [];

    // Run rule-based checks first (fast)
    for (const [filename, content] of Object.entries(files)) {
      if (iacType === 'bicep') {
        findings.push(...this.checkBicepSecurity(filename, content));
      } else {
        findings.push(...this.checkTerraformSecurity(filename, content));
      }
    }

    // Run AI-based deep analysis for main/primary files
    const primaryFiles = Object.entries(files).filter(([name]) => 
      name.includes('main.') || name === 'variables.tf' || name === 'parameters.bicep'
    );

    if (primaryFiles.length > 0) {
      try {
        for (const [filename, content] of primaryFiles) {
          const aiFindings = await this.runAISecurityAnalysis(filename, content, iacType);
          findings.push(...aiFindings);
        }
      } catch (error: any) {
        logger.warn({ error: error.message }, 'AI security analysis failed, using rule-based only');
      }
    }

    const summary = {
      critical: findings.filter(f => f.severity === 'critical').length,
      high: findings.filter(f => f.severity === 'high').length,
      medium: findings.filter(f => f.severity === 'medium').length,
      low: findings.filter(f => f.severity === 'low').length,
      info: findings.filter(f => f.severity === 'info').length,
    };

    logger.info({ summary, totalFindings: findings.length }, 'Security assessment complete');

    return { findings, summary };
  }

  /**
   * Rule-based security checks for Bicep code
   */
  private checkBicepSecurity(filename: string, content: string): SecurityFinding[] {
    const findings: SecurityFinding[] = [];
    const lines = content.split('\n');

    lines.forEach((line, index) => {
      const lineNum = index + 1;

      // Check for public network access
      if (line.includes('publicNetworkAccess') && line.includes("'Enabled'")) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'high',
          category: 'Network Security',
          issue: 'Public network access is enabled',
          suggestion: 'Consider setting publicNetworkAccess to \'Disabled\' and use private endpoints',
          cweId: 'CWE-284'
        });
      }

      // Check for insecure TLS versions
      if (line.match(/minimalTlsVersion.*['"]1\.[01]['"]/)) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'high',
          category: 'Cryptography',
          issue: 'Outdated TLS version (1.0 or 1.1)',
          suggestion: 'Use TLS 1.2 or higher: minimalTlsVersion: \'TLS1_2\'',
          cweId: 'CWE-326'
        });
      }

      // Check for HTTP-only endpoints
      if (line.includes('supportsHttpsTrafficOnly') && line.includes('false')) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Data Protection',
          issue: 'HTTPS enforcement is disabled',
          suggestion: 'Enable HTTPS-only traffic: supportsHttpsTrafficOnly: true',
          cweId: 'CWE-319'
        });
      }

      // Check for disabled encryption
      if (line.match(/encryption.*disabled/i) || 
          (line.includes('encryption') && line.includes('false'))) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Data Protection',
          issue: 'Encryption at rest is disabled',
          suggestion: 'Enable encryption for data at rest',
          cweId: 'CWE-311'
        });
      }

      // Check for exposed secrets in parameters
      if (line.match(/@secure\(\)/) === null && 
          line.match(/param.*(password|secret|key|token|connectionString)/i)) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Secret Management',
          issue: 'Sensitive parameter not marked as @secure()',
          suggestion: 'Add @secure() decorator to sensitive parameters',
          cweId: 'CWE-312'
        });
      }

      // Check for hardcoded secrets
      if (line.match(/['"][A-Za-z0-9+/]{40,}['"]/) && 
          line.match(/(password|secret|key|token)/i)) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Secret Management',
          issue: 'Potential hardcoded secret detected',
          suggestion: 'Use Key Vault references or secure parameters instead of hardcoding secrets',
          cweId: 'CWE-798'
        });
      }

      // Check for missing diagnostic settings
      if (line.match(/resource.*Microsoft\.(Storage|Sql|KeyVault|Web)/)) {
        const hasMonitoring = content.includes('Microsoft.Insights/diagnosticSettings');
        if (!hasMonitoring) {
          findings.push({
            file: filename,
            line: lineNum,
            severity: 'medium',
            category: 'Monitoring',
            issue: 'No diagnostic settings configured',
            suggestion: 'Add diagnostic settings to enable logging and monitoring',
            cweId: 'CWE-778'
          });
        }
      }

      // Check for unrestricted firewall rules
      if (line.includes('startIpAddress') && line.includes("'0.0.0.0'") &&
          line.includes('endIpAddress') && content.includes("'255.255.255.255'")) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Network Security',
          issue: 'Firewall rule allows all IP addresses',
          suggestion: 'Restrict IP ranges to specific trusted networks',
          cweId: 'CWE-284'
        });
      }

      // Check for anonymous access
      if (line.includes('allowBlobPublicAccess') && line.includes('true')) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'high',
          category: 'Access Control',
          issue: 'Anonymous blob access is enabled',
          suggestion: 'Disable public blob access: allowBlobPublicAccess: false',
          cweId: 'CWE-306'
        });
      }
    });

    return findings;
  }

  /**
   * Rule-based security checks for Terraform code
   */
  private checkTerraformSecurity(filename: string, content: string): SecurityFinding[] {
    const findings: SecurityFinding[] = [];
    const lines = content.split('\n');

    lines.forEach((line, index) => {
      const lineNum = index + 1;

      // Check for public network access
      if (line.includes('public_network_access_enabled') && line.includes('true')) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'high',
          category: 'Network Security',
          issue: 'Public network access is enabled',
          suggestion: 'Set public_network_access_enabled = false and use private endpoints',
          cweId: 'CWE-284'
        });
      }

      // Check for insecure TLS versions
      if (line.match(/minimum_tls_version\s*=\s*["']1\.[01]["']/)) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'high',
          category: 'Cryptography',
          issue: 'Outdated TLS version (1.0 or 1.1)',
          suggestion: 'Use TLS 1.2 or higher: minimum_tls_version = "TLS1_2"',
          cweId: 'CWE-326'
        });
      }

      // Check for HTTP-only endpoints
      if (line.includes('https_only') && line.includes('false')) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Data Protection',
          issue: 'HTTPS enforcement is disabled',
          suggestion: 'Enable HTTPS-only traffic: https_only = true',
          cweId: 'CWE-319'
        });
      }

      // Check for disabled encryption
      if ((line.includes('enable_https_traffic_only') && line.includes('false')) ||
          (line.includes('infrastructure_encryption_enabled') && line.includes('false'))) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Data Protection',
          issue: 'Encryption is disabled',
          suggestion: 'Enable encryption for data protection',
          cweId: 'CWE-311'
        });
      }

      // Check for sensitive variables without sensitive flag
      if (line.match(/variable\s+".*(?:password|secret|key|token|connection_string)/) &&
          !content.slice(index * 50, (index + 10) * 50).includes('sensitive = true')) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Secret Management',
          issue: 'Sensitive variable not marked as sensitive',
          suggestion: 'Add "sensitive = true" to variable block',
          cweId: 'CWE-312'
        });
      }

      // Check for hardcoded secrets
      if (line.match(/["'][A-Za-z0-9+/]{40,}["']/) && 
          line.match(/(password|secret|key|token)/i)) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Secret Management',
          issue: 'Potential hardcoded secret detected',
          suggestion: 'Use Azure Key Vault data source or variables instead of hardcoding secrets',
          cweId: 'CWE-798'
        });
      }

      // Check for unrestricted CIDR blocks
      if (line.match(/cidr_blocks?\s*=\s*\["0\.0\.0\.0\/0"\]/) ||
          line.match(/source_address_prefix\s*=\s*"\*"/)) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'critical',
          category: 'Network Security',
          issue: 'Network rule allows traffic from all sources',
          suggestion: 'Restrict to specific IP ranges or VNets',
          cweId: 'CWE-284'
        });
      }

      // Check for anonymous access
      if (line.includes('allow_blob_public_access') && line.includes('true')) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'high',
          category: 'Access Control',
          issue: 'Anonymous blob access is enabled',
          suggestion: 'Disable public blob access: allow_blob_public_access = false',
          cweId: 'CWE-306'
        });
      }

      // Check for default network access
      if (line.includes('default_action') && line.includes('"Allow"')) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'high',
          category: 'Network Security',
          issue: 'Network default action is Allow',
          suggestion: 'Set default_action = "Deny" and explicitly allow required traffic',
          cweId: 'CWE-284'
        });
      }

      // Check for missing identity configuration
      if (line.match(/resource\s+"azurerm_(app_service|function_app|container_app|kubernetes_cluster)/) &&
          !content.includes('identity {')) {
        findings.push({
          file: filename,
          line: lineNum,
          severity: 'medium',
          category: 'Identity & Access',
          issue: 'Managed identity not configured',
          suggestion: 'Enable managed identity for secure Azure service authentication',
          cweId: 'CWE-798'
        });
      }
    });

    return findings;
  }

  /**
   * AI-powered deep security analysis using Azure OpenAI
   */
  private async runAISecurityAnalysis(
    filename: string,
    content: string,
    iacType: string
  ): Promise<SecurityFinding[]> {
    if (!endpoint || !deployment) {
      logger.warn('Azure OpenAI not configured, skipping AI security analysis');
      return [];
    }

    const client = new OpenAIClient(endpoint, this.credential);

    const prompt = `Analyze this ${iacType.toUpperCase()} infrastructure code for security vulnerabilities and misconfigurations.

Focus on:
- CIS Azure Benchmarks
- OWASP Cloud Security guidelines  
- Azure Well-Architected Framework security pillar
- Industry best practices

Return findings in this exact JSON format:
{
  "findings": [
    {
      "line": <line_number>,
      "severity": "critical|high|medium|low|info",
      "category": "<category>",
      "issue": "<description>",
      "suggestion": "<fix_recommendation>",
      "cweId": "<CWE-XXX>"
    }
  ]
}

Code to analyze:
\`\`\`${iacType}
${content}
\`\`\`

Only return valid JSON, no additional text.`;

    try {
      const response = await client.getChatCompletions(deployment, [
        { role: 'system', content: 'You are a cloud security expert specializing in Azure infrastructure security analysis.' },
        { role: 'user', content: prompt }
      ], {
        temperature: 0.3,
        maxTokens: 2000
      });

      const aiResponse = response.choices[0]?.message?.content?.trim() || '{}';
      const parsed = JSON.parse(aiResponse);

      return (parsed.findings || []).map((f: any) => ({
        ...f,
        file: filename
      }));

    } catch (error: any) {
      logger.error({ error: error.message, filename }, 'AI security analysis failed');
      return [];
    }
  }
}
