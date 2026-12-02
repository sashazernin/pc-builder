import type { IconType } from 'react-icons'
import { HiBolt, HiComputerDesktop, HiCpuChip } from 'react-icons/hi2'
import { PiGraphicsCardBold } from 'react-icons/pi'
import { LuCircuitBoard, LuDisc3, LuFan, LuHardDrive, LuMemoryStick } from 'react-icons/lu'
import type { CategoryId } from '../../i18n/messages'

export const CATEGORY_ICONS: Record<CategoryId, IconType> = {
  case: HiComputerDesktop,
  caseFan: LuFan,
  motherboard: LuCircuitBoard,
  cpu: HiCpuChip,
  gpu: PiGraphicsCardBold,
  ram: LuMemoryStick,
  psu: HiBolt,
  optical: LuDisc3,
  cooler: LuFan,
  disk: LuHardDrive,
}