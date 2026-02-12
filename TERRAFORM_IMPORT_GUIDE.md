# Terraform Import Generation Feature

## Overview

The Azure Modular IaC Generator now automatically generates Terraform import configurations to help you manage existing Azure resources with Terraform.

## What Gets Generated

When you select **Terraform** as your IaC format, the tool now generates three additional files:

### 1. `imports.tf` - Import Blocks (Terraform 1.5+)
```hcl
# Import blocks for Terraform 1.5+ (recommended)
# Run: terraform plan -generate-config-out=imported.tf
# Then: terraform apply

import {
  to = azurerm_storage_account.mystorageaccount
  id = "/subscriptions/{sub-id}/resourceGroups/{rg}/providers/Microsoft.Storage/storageAccounts/mystorageaccount"
}

import {
  to = azurerm_virtual_network.myvnet
  id = "/subscriptions/{sub-id}/resourceGroups/{rg}/providers/Microsoft.Network/virtualNetworks/myvnet"
}
```

### 2. `scripts/import.sh` - Bash Import Script
```bash
#!/bin/bash
# Import commands for Terraform < 1.5
# Make sure to run terraform init first

terraform import azurerm_storage_account.mystorageaccount "/subscriptions/{sub-id}/resourceGroups/{rg}/providers/Microsoft.Storage/storageAccounts/mystorageaccount"
terraform import azurerm_virtual_network.myvnet "/subscriptions/{sub-id}/resourceGroups/{rg}/providers/Microsoft.Network/virtualNetworks/myvnet"
```

### 3. `scripts/import.ps1` - PowerShell Import Script
```powershell
# Import commands for Terraform < 1.5 (PowerShell)
# Make sure to run terraform init first

terraform import azurerm_storage_account.mystorageaccount "/subscriptions/{sub-id}/resourceGroups/{rg}/providers/Microsoft.Storage/storageAccounts/mystorageaccount"
terraform import azurerm_virtual_network.myvnet "/subscriptions/{sub-id}/resourceGroups/{rg}/providers/Microsoft.Network/virtualNetworks/myvnet"
```

## Usage Scenarios

### Scenario 1: Managing Existing Azure Resources

**Problem:** You have existing Azure resources deployed (manually, via Portal, ARM templates, etc.) and want to start managing them with Terraform.

**Solution:** Use the import feature to bring existing resources into Terraform state.

**Steps:**

#### Using Terraform 1.5+ (Recommended)

```bash
# 1. Initialize Terraform
terraform init

# 2. Terraform will read imports.tf and import resources automatically
terraform plan -generate-config-out=imported.tf

# 3. Review the generated configuration
cat imported.tf

# 4. Merge imported.tf with your existing .tf files if needed
# 5. Apply to complete the import
terraform apply

# 6. Verify resources are in state
terraform state list
```

#### Using Terraform < 1.5

```bash
# 1. Initialize Terraform
terraform init

# 2. Run the import script
# Linux/Mac:
chmod +x scripts/import.sh
./scripts/import.sh

# Windows (PowerShell):
.\scripts\import.ps1

# 3. Verify state
terraform state list

# 4. Make sure your .tf files match the imported resources
terraform plan  # Should show "No changes"
```

### Scenario 2: Migrating from ARM/Bicep to Terraform

**Problem:** You have infrastructure deployed with ARM templates or Bicep and want to migrate to Terraform.

**Solution:**

```bash
# 1. Generate Terraform code from existing resources
#    (Done via the Azure Modular IaC Generator UI)

# 2. Download the generated zip file

# 3. Extract and navigate to the directory
cd my-terraform-project

# 4. Initialize
terraform init

# 5. Import existing resources (Terraform 1.5+)
terraform plan -generate-config-out=imported.tf
terraform apply

# 6. Now you can manage these resources with Terraform
terraform plan  # Make changes to .tf files
terraform apply # Apply changes
```

### Scenario 3: Disaster Recovery / State Reconstruction

**Problem:** You lost your Terraform state file but resources still exist in Azure.

**Solution:**

```bash
# 1. Regenerate the Terraform configuration from existing Azure resources

# 2. Initialize new state
terraform init

# 3. Import all resources back into state
terraform plan -generate-config-out=imported.tf
terraform apply

# 4. Verify everything is imported
terraform state list
```

## Technical Details

### How It Works

1. **Resource Discovery:** The tool queries Azure Resource Graph API to get all resources in the selected resource group
2. **ID Extraction:** Each resource's full Azure Resource ID is extracted (e.g., `/subscriptions/{sub}/resourceGroups/{rg}/providers/{type}/{name}`)
3. **Type Mapping:** ARM resource types are mapped to Terraform resource types (e.g., `Microsoft.Storage/storageAccounts` → `azurerm_storage_account`)
4. **Import Generation:** For each resource, the tool generates:
   - Import block with resource address and Azure ID
   - Shell command for legacy import
   - Properly sanitized resource names

### Supported Resource Types

The import generation supports all resource types that the Terraform converter handles, including:

- **Compute:** Virtual Machines, VM Scale Sets
- **Networking:** Virtual Networks, NSGs, Public IPs, Load Balancers
- **Storage:** Storage Accounts, Managed Disks
- **Databases:** SQL Servers, PostgreSQL, MySQL, Cosmos DB
- **Containers:** AKS, Container Registry, Container Instances
- **App Services:** Web Apps, Function Apps, App Service Plans
- **Messaging:** Service Bus, Event Hub
- **Security:** Key Vault
- **Monitoring:** Log Analytics, Application Insights
- **AI/ML:** Cognitive Services
- And more...

### Resource Naming

Resource names in Terraform must:
- Start with a letter
- Contain only letters, numbers, and underscores
- Be unique within the configuration

The tool automatically sanitizes Azure resource names to meet these requirements:
- Replaces invalid characters with underscores
- Ensures names start with a letter
- Converts to lowercase

Example:
- Azure: `my-storage-account-001`
- Terraform: `my_storage_account_001`

## Best Practices

### 1. Always Review Generated Code

```bash
# After import, verify the configuration matches reality
terraform plan  # Should show "No changes" if correct
```

### 2. Test in Non-Production First

```bash
# Import dev resources first
terraform import azurerm_storage_account.dev_storage "/subscriptions/.../dev-storage"

# Verify it works
terraform plan

# Then proceed with production
```

### 3. Version Control Your State

```hcl
terraform {
  backend "azurerm" {
    resource_group_name  = "terraform-state-rg"
    storage_account_name = "tfstateunique"
    container_name       = "tfstate"
    key                  = "myproject.tfstate"
  }
}
```

### 4. Handle Dependencies Carefully

Some resources depend on others (e.g., VM depends on NIC, NIC depends on VNET). Import in order:

```bash
# Import in dependency order
terraform import azurerm_virtual_network.vnet "/subscriptions/.../vnet"
terraform import azurerm_subnet.subnet "/subscriptions/.../subnet"
terraform import azurerm_network_interface.nic "/subscriptions/.../nic"
terraform import azurerm_virtual_machine.vm "/subscriptions/.../vm"
```

Or use Terraform 1.5+ which handles this automatically.

### 5. Selective Import

You don't have to import all resources at once:

```bash
# Comment out resources in imports.tf you don't want yet
# Or selectively run import commands

terraform import azurerm_storage_account.important_storage "/subscriptions/.../storage"
# Skip others for now
```

## Troubleshooting

### Problem: "Resource already exists in state"

```
Error: resource already exists in state
```

**Solution:**
```bash
# Remove from state and reimport
terraform state rm azurerm_storage_account.mystorageaccount
terraform import azurerm_storage_account.mystorageaccount "/subscriptions/.../mystorageaccount"
```

### Problem: "Configuration doesn't match imported resource"

```
Error: configuration doesn't match imported state
```

**Solution:**
```bash
# With Terraform 1.5+, let it generate the config
terraform plan -generate-config-out=imported.tf

# Review and merge imported.tf into your files
```

### Problem: Import fails with "invalid resource ID"

**Solution:**
- Verify the resource still exists in Azure
- Check the resource ID format in imports.tf
- Ensure you're authenticated to the correct subscription

```bash
az account show  # Check current subscription
az resource show --ids "/subscriptions/.../mystorageaccount"  # Verify resource exists
```

### Problem: "Unsupported resource type"

**Solution:**
- Some Azure resources may not have Terraform providers yet
- You can manually add them to your .tf files
- Or skip importing that specific resource

## Comparison: Import Methods

| Feature | Terraform 1.5+ (imports.tf) | Legacy (import.sh/ps1) |
|---------|----------------------------|------------------------|
| **Syntax** | Declarative import blocks | Imperative commands |
| **Config Generation** | ✅ Auto-generates .tf files | ❌ Manual creation needed |
| **Version** | Requires Terraform 1.5+ | Works with all versions |
| **Recommended** | ✅ Yes | Only for legacy Terraform |
| **Ease of Use** | Very easy | Moderate |
| **Bulk Import** | Excellent | Good |
| **Error Handling** | Better | Manual checking needed |

## Example Workflow

### Complete Migration Example

```bash
# Step 1: Generate Terraform from existing Azure resources
# (Done via Azure Modular IaC Generator UI - select Terraform format)

# Step 2: Download and extract generated files
unzip terraform-export.zip
cd terraform-export

# Step 3: Review the files
ls -la
# main.tf, variables.tf, imports.tf, scripts/, modules/

# Step 4: Initialize Terraform
terraform init

# Step 5: Import existing resources (Terraform 1.5+)
terraform plan -generate-config-out=imported.tf
# Terraform will:
# - Read imports.tf
# - Connect to Azure
# - Import each resource into state
# - Generate matching configuration in imported.tf

# Step 6: Review generated configuration
cat imported.tf
# Compare with your modules/*.tf files

# Step 7: Apply to finalize import
terraform apply
# Type 'yes' to confirm

# Step 8: Verify everything is in state
terraform state list
# Should show all imported resources

# Step 9: Make a test change
# Edit modules/storage.tf to change a tag
terraform plan  # Should show the tag change
terraform apply # Apply the change

# Step 10: Celebrate! You're now managing Azure with Terraform
```

## Additional Resources

- [Terraform Import Documentation](https://www.terraform.io/docs/cli/commands/import.html)
- [Import Blocks (Terraform 1.5+)](https://www.terraform.io/language/import)
- [Azure Provider Documentation](https://registry.terraform.io/providers/hashicorp/azurerm/latest/docs)
- [Terraform State Management](https://www.terraform.io/docs/language/state/index.html)

## Support

For issues or questions:
1. Check the generated README.md in your Terraform export
2. Review Terraform logs: `TF_LOG=DEBUG terraform plan`
3. Verify Azure authentication: `az account show`
4. Ensure resource IDs are correct: `az resource show --ids "<id>"`

---

**Generated by:** Azure Modular IaC Generator  
**Feature:** Terraform Import Generation  
**Version:** 2.0  
**Date:** January 2026
