export interface UserIdentity {
  uid: string;
  displayName: string;
  color: string; // Hex color assigned on login
}

export interface CellData {
  value: string; // Evaluated result
  raw: string; // Raw input (e.g., "=SUM(A1:A2)")
  lastModifiedBy: string; // uid
  format?: { bold?: boolean; italic?: boolean; color?: string };
}

export interface DocumentState {
  id: string;
  title: string;
  cells: Record<string, CellData>;
  createdAt: number;
  ownerId: string;
}

export interface PresenceState {
  user: UserIdentity;
  focusedCell: string | null;
  status: 'online' | 'offline';
}

export interface CellLock {
  uid: string;
  displayName: string;
  color: string;
}
