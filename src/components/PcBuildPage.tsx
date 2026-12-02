import { PcBuildScene } from './PcBuildScene'
import { BUILD_FORM_LEFT, BUILD_FORM_RIGHT } from './buildForm/buildFormConfig'
import { BuildCompactCategoryForm } from './buildForm/BuildCompactCategoryForm'
import { BuildHoverProvider } from './buildForm/BuildHoverContext'
import { BuildPcieCompatibilityProvider } from './buildForm/BuildPcieCompatibilityContext'
import { BuildRamCompatibilityProvider } from './buildForm/BuildRamCompatibilityContext'
import { BuildFormFactorCompatibilityProvider } from './buildForm/BuildFormFactorCompatibilityContext'
import { BuildPsuFormFactorCompatibilityProvider } from './buildForm/BuildPsuFormFactorCompatibilityContext'
import { BuildIntegratedGraphicsCompatibilityProvider } from './buildForm/BuildIntegratedGraphicsCompatibilityContext'
import { BuildStorageCompatibilityProvider } from './buildForm/BuildStorageCompatibilityContext'
import { BuildGpuLengthCompatibilityProvider } from './buildForm/BuildGpuLengthCompatibilityContext'
import { BuildCoolerHeightCompatibilityProvider } from './buildForm/BuildCoolerHeightCompatibilityContext'
import { BuildCaseLiquidCoolingCompatibilityProvider } from './buildForm/BuildCaseLiquidCoolingCompatibilityContext'
import { BuildCpuCoolerThermalCompatibilityProvider } from './buildForm/BuildCpuCoolerThermalCompatibilityContext'
import { BuildOpticalBayCompatibilityProvider } from './buildForm/BuildOpticalBayCompatibilityContext'
import { BuildOpticalUsbCWarningProvider } from './buildForm/BuildOpticalUsbCWarningContext'
import { BuildSocketCompatibilityProvider } from './buildForm/BuildSocketCompatibilityContext'
import { BuildCoolerSocketCompatibilityProvider } from './buildForm/BuildCoolerSocketCompatibilityContext'
import { BuildBuildPowerProvider } from './buildForm/BuildBuildPowerContext'
import { BuildProductPriceProvider } from './buildForm/BuildProductPriceContext'
import { BuildLightingCompatibilityProvider } from './buildForm/BuildLightingCompatibilityContext'
import { BuildCaseFanSlotsProvider } from './buildForm/BuildCaseFanSlotsContext'
import { BuildStateProvider } from './buildForm/BuildStateContext'
import { BuildTotalPrice } from './BuildTotalPrice'
import { BuildFormSidebar } from './buildForm/BuildFormSidebar'
import './PcBuildPage.css'

function PcBuildPageContent() {
  return (
    <main className="pc-build-page">
      <BuildFormSidebar categories={BUILD_FORM_LEFT} side="left" />

      <div className="pc-build-page__scene">
        <PcBuildScene />
        <BuildCompactCategoryForm />
        <BuildTotalPrice />
      </div>

      <BuildFormSidebar categories={BUILD_FORM_RIGHT} side="right" />
    </main>
  )
}

export function PcBuildPage() {
  return (
    <BuildHoverProvider>
      <BuildStateProvider>
      <BuildLightingCompatibilityProvider>
      <BuildCaseFanSlotsProvider>
      <BuildSocketCompatibilityProvider>
      <BuildCoolerSocketCompatibilityProvider>
      <BuildFormFactorCompatibilityProvider>
      <BuildPsuFormFactorCompatibilityProvider>
      <BuildIntegratedGraphicsCompatibilityProvider>
      <BuildStorageCompatibilityProvider>
      <BuildGpuLengthCompatibilityProvider>
      <BuildCoolerHeightCompatibilityProvider>
      <BuildCaseLiquidCoolingCompatibilityProvider>
      <BuildCpuCoolerThermalCompatibilityProvider>
      <BuildOpticalBayCompatibilityProvider>
      <BuildOpticalUsbCWarningProvider>
      <BuildRamCompatibilityProvider>
      <BuildPcieCompatibilityProvider>
      <BuildBuildPowerProvider>
      <BuildProductPriceProvider>
      <PcBuildPageContent />
      </BuildProductPriceProvider>
      </BuildBuildPowerProvider>
      </BuildPcieCompatibilityProvider>
      </BuildRamCompatibilityProvider>
      </BuildOpticalUsbCWarningProvider>
      </BuildOpticalBayCompatibilityProvider>
      </BuildCpuCoolerThermalCompatibilityProvider>
      </BuildCaseLiquidCoolingCompatibilityProvider>
      </BuildCoolerHeightCompatibilityProvider>
      </BuildGpuLengthCompatibilityProvider>
      </BuildStorageCompatibilityProvider>
      </BuildIntegratedGraphicsCompatibilityProvider>
      </BuildPsuFormFactorCompatibilityProvider>
      </BuildFormFactorCompatibilityProvider>
      </BuildCoolerSocketCompatibilityProvider>
      </BuildSocketCompatibilityProvider>
      </BuildCaseFanSlotsProvider>
      </BuildLightingCompatibilityProvider>
      </BuildStateProvider>
    </BuildHoverProvider>
  )
}