import {
  Ban,
  Banknote,
  CalendarCheck,
  DoorClosed,
  Ellipsis,
  Layers,
  MapPinOff,
  MessageSquareExclamationPoint,
  ReceiptText,
  SearchX,
  Truck,
  type LucideIcon,
} from 'lucide-react-native';
import { getOutcome } from '../../domain/catalog';
import type { OutcomeCode, SyncStatus } from '../../domain/types';
import type { Palette } from '../../theme/colors';

const ICONS: Record<OutcomeCode, LucideIcon> = {
  promise_to_pay: CalendarCheck,
  installment_plan: Layers,
  payment_collected: Banknote,
  already_paid: ReceiptText,
  refused: Ban,
  dispute: MessageSquareExclamationPoint,
  nobody_home: DoorClosed,
  house_not_found: SearchX,
  wrong_location: MapPinOff,
  shifted_sold: Truck,
  other: Ellipsis,
};

const COLORS: Record<OutcomeCode, keyof Palette> = {
  promise_to_pay: 'tint',
  installment_plan: 'purple',
  payment_collected: 'green',
  already_paid: 'mint',
  refused: 'red',
  dispute: 'orange',
  nobody_home: 'yellow',
  house_not_found: 'gray',
  wrong_location: 'pink',
  shifted_sold: 'teal',
  other: 'gray',
};

export interface OutcomeVisual {
  label: string;
  description: string;
  icon: LucideIcon;
  color: string;
}

export function outcomeVisual(
  code: OutcomeCode,
  colors: Palette,
): OutcomeVisual {
  const def = getOutcome(code);
  return {
    label: def.label,
    description: def.description,
    icon: ICONS[code],
    color: colors[COLORS[code]],
  };
}

export function syncVisual(
  status: SyncStatus,
  colors: Palette,
): { label: string; color: string } {
  switch (status) {
    case 'synced':
      return { label: 'Synced', color: colors.green };
    case 'syncing':
      return { label: 'Uploading…', color: colors.tint };
    case 'failed':
      return { label: 'Failed', color: colors.red };
    default:
      return { label: 'Pending upload', color: colors.orange };
  }
}
