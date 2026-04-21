export type CapsuleStatus =
  | 'active'
  | 'full'
  | 'in_transit'
  | 'regenerating'
  | 'inactive';

export interface Capsule {
  id: string;
  ownerId: string;
  status: CapsuleStatus;
  co2Capacity: number;
  co2Absorbed: number;
  lastRegenAt: Date | null;
  cycles: number;
  createdAt: Date;
  nickname?: string;
}

export type LogEventType =
  | 'scan'
  | 'unlock'
  | 'submit_regen'
  | 'regen_start'
  | 'regen_complete'
  | 'status_change';

export interface CapsuleLog {
  id: string;
  capsuleId: string;
  userId: string;
  eventType: LogEventType;
  timestamp: Date;
  note?: string;
  previousStatus?: CapsuleStatus;
  newStatus?: CapsuleStatus;
}

export interface User {
  uid: string;
  email: string;
  displayName: string;
  assignedCapsules: string[];
}

export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
  ScanResult: { capsuleId: string };
  CapsuleDetail: { capsuleId: string };
  RegenWorkflow: { capsuleId: string };
  History: { capsuleId: string };
};

export type TabParamList = {
  Home: undefined;
  Scan: undefined;
  Dashboard: undefined;
  Profile: undefined;
};
