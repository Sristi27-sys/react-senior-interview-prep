export type DeviceStatus = 'online' | 'offline' | 'degraded' | 'rebooting';

export interface Device {
  id: string;
  name: string;
  site: string;
  ip: string;
  status: DeviceStatus;
  firmware: string;
  lastSeen: number;
}

/** One RFID tag-location event (what Kafka -> WebSocket would deliver). */
export interface TagEvent {
  epc: string;
  x: number;
  y: number;
  rssi: number;
  ts: number;
}

export type ServerMessage =
  | { type: 'tags'; payload: TagEvent[] }
  | { type: 'pong'; ts: number };

export interface Holding {
  id: number;
  symbol: string;
  name: string;
  sector: string;
  qty: number;
  avgPrice: number;
  ltp: number;
}

export interface Bid {
  id: string;
  bidder: string;
  amount: number;
  ts: number;
  pending?: boolean;
}
