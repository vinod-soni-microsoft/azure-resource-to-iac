import { create } from 'zustand';
import type {
  ResourceGroupSummary,
  AzureResourceSummary,
  GenerationRequest,
  GenerationResponse
} from '../types';

interface AppState {
  // Resource Groups
  resourceGroups: ResourceGroupSummary[];
  selectedResourceGroup: ResourceGroupSummary | null;
  resourceGroupsLoading: boolean;
  
  // Resources
  resources: AzureResourceSummary[];
  selectedResources: string[];
  includeAllResources: boolean;
  resourcesLoading: boolean;
  
  // Generation Options
  generationOptions: {
    iacType: 'bicep' | 'terraform';
    modularize: boolean;
    includeRbac: boolean;
    includePolicy: boolean;
    includeLocks: boolean;
    includeDiagnostics: boolean;
    parameterize: boolean;
    runGapFixer: boolean;
    runSecurityAssessment: boolean;
  };
  
  // Generation Result
  generationResult: GenerationResponse | null;
  generationLoading: boolean;
  generationError: string | null;
  
  // Actions
  setResourceGroups: (rgs: ResourceGroupSummary[]) => void;
  setSelectedResourceGroup: (rg: ResourceGroupSummary | null) => void;
  setResourceGroupsLoading: (loading: boolean) => void;
  
  setResources: (resources: AzureResourceSummary[]) => void;
  setSelectedResources: (ids: string[]) => void;
  toggleResource: (id: string) => void;
  setIncludeAllResources: (include: boolean) => void;
  setResourcesLoading: (loading: boolean) => void;
  
  updateGenerationOptions: (options: Partial<AppState['generationOptions']>) => void;
  
  setGenerationResult: (result: GenerationResponse | null) => void;
  setGenerationLoading: (loading: boolean) => void;
  setGenerationError: (error: string | null) => void;
  
  reset: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Initial state
  resourceGroups: [],
  selectedResourceGroup: null,
  resourceGroupsLoading: false,
  
  resources: [],
  selectedResources: [],
  includeAllResources: true,
  resourcesLoading: false,
  
  generationOptions: {
    iacType: 'bicep',
    modularize: true,
    includeRbac: true,
    includePolicy: true,
    includeLocks: true,
    includeDiagnostics: true,
    parameterize: true,
    runGapFixer: false,
    runSecurityAssessment: false
  },
  
  generationResult: null,
  generationLoading: false,
  generationError: null,
  
  // Actions
  setResourceGroups: (rgs) => set({ resourceGroups: rgs }),
  setSelectedResourceGroup: (rg) => set({ 
    selectedResourceGroup: rg,
    resources: [],
    selectedResources: [],
    generationResult: null
  }),
  setResourceGroupsLoading: (loading) => set({ resourceGroupsLoading: loading }),
  
  setResources: (resources) => set({ resources }),
  setSelectedResources: (ids) => set({ selectedResources: ids }),
  toggleResource: (id) => set((state) => ({
    selectedResources: state.selectedResources.includes(id)
      ? state.selectedResources.filter(rid => rid !== id)
      : [...state.selectedResources, id]
  })),
  setIncludeAllResources: (include) => set({ includeAllResources: include }),
  setResourcesLoading: (loading) => set({ resourcesLoading: loading }),
  
  updateGenerationOptions: (options) => set((state) => ({
    generationOptions: { ...state.generationOptions, ...options }
  })),
  
  setGenerationResult: (result) => set({ generationResult: result }),
  setGenerationLoading: (loading) => set({ generationLoading: loading }),
  setGenerationError: (error) => set({ generationError: error }),
  
  reset: () => set({
    selectedResourceGroup: null,
    resources: [],
    selectedResources: [],
    includeAllResources: true,
    generationResult: null,
    generationError: null
  })
}));
