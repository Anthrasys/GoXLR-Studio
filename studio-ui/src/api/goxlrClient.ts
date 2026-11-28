import { applyPatch, type Operation } from 'fast-json-patch';
import type { DaemonStatus } from '../types/goxlr';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected';

type StatusListener = (status: DaemonStatus) => void;
type ConnectionListener = (state: ConnectionState, error?: string) => void;
type MicLevelListener = (level: number) => void;

class GoXLRClient {
  private ws: WebSocket | null = null;
  private status: DaemonStatus | null = null;
  private reqId = 1;
  private reconnectTimer: number | null = null;
  private micPollTimer: number | null = null;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

  private statusListeners = new Set<StatusListener>();
  private connListeners = new Set<ConnectionListener>();
  private micLevelListeners = new Set<MicLevelListener>();
  private connState: ConnectionState = 'disconnected';
  private activeSerial: string | null = null;

  public getWsUrl(): string {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host || '127.0.0.1:14564';
    return `${protocol}//${host}/api/websocket`;
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.setConnState('connecting');

    try {
      const ws = new WebSocket(this.getWsUrl());
      this.ws = ws;

      ws.onopen = () => {
        this.setConnState('connected');
        this.request('GetStatus')
          .then((resp) => {
            if (resp && typeof resp === 'object' && 'Status' in resp) {
              this.status = (resp as { Status: DaemonStatus }).Status;
              this.syncActiveSerial();
              this.emitStatus();
              this.startMicPolling();
            }
          })
          .catch((err) => console.error('[GoXLR] GetStatus failed:', err));
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data as string) as { id: number; data: unknown };
          const { id, data } = parsed;

          if (data && typeof data === 'object' && 'Patch' in data) {
            if (this.status) {
              const ops = (data as { Patch: Operation[] }).Patch;
              const clone = structuredClone(this.status);
              applyPatch(clone, ops, false, true);
              this.status = clone;
              this.syncActiveSerial();
              this.emitStatus();
            }
            return;
          }

          if (data && typeof data === 'object' && 'MicLevel' in data) {
            const lvl = (data as { MicLevel: number }).MicLevel;
            this.micLevelListeners.forEach((cb) => cb(lvl));
          }

          const handler = this.pending.get(id);
          if (handler) {
            this.pending.delete(id);
            if (data && typeof data === 'object' && 'Error' in data) {
              handler.reject(new Error((data as { Error: string }).Error));
            } else {
              handler.resolve(data);
            }
          }
        } catch (err) {
          console.error('[GoXLR] Failed to parse message:', err);
        }
      };

      ws.onerror = () => {
        this.setConnState('disconnected', 'Impossible de joindre le daemon GoXLR (port 14564)');
      };

      ws.onclose = () => {
        this.stopMicPolling();
        this.pending.forEach((p) => p.reject(new Error('WebSocket closed')));
        this.pending.clear();
        this.ws = null;
        this.setConnState('disconnected');
        this.scheduleReconnect();
      };
    } catch (err) {
      this.setConnState('disconnected', String(err));
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2000);
  }

  private syncActiveSerial(): void {
    if (!this.status) return;
    const serials = Object.keys(this.status.mixers);
    if (serials.length === 0) {
      this.activeSerial = null;
    } else if (!this.activeSerial || !this.status.mixers[this.activeSerial]) {
      this.activeSerial = serials[0];
    }
  }

  public setActiveSerial(serial: string): void {
    this.activeSerial = serial;
  }

  private startMicPolling(): void {
    this.stopMicPolling();
    this.micPollTimer = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN && this.activeSerial && !document.hidden) {
        this.request({ GetMicLevel: this.activeSerial }).catch(() => {});
      }
    }, 85);
  }

  private stopMicPolling(): void {
    if (this.micPollTimer !== null) {
      window.clearInterval(this.micPollTimer);
      this.micPollTimer = null;
    }
  }

  private setConnState(state: ConnectionState, error?: string): void {
    this.connState = state;
    this.connListeners.forEach((cb) => cb(state, error));
  }

  private emitStatus(): void {
    if (!this.status) return;
    const snap = this.status;
    this.statusListeners.forEach((cb) => cb(snap));
  }

  public request(data: unknown): Promise<unknown> {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('Daemon déconnecté'));
        return;
      }
      const id = this.reqId++;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, data }));
    });
  }

  public sendCommand(serial: string, command: Record<string, unknown>): Promise<unknown> {
    return this.request({ Command: [serial, command] });
  }

  public sendDaemonCommand(command: string | Record<string, unknown>): Promise<unknown> {
    return this.request({ Daemon: command });
  }

  public onStatus(cb: StatusListener): () => void {
    this.statusListeners.add(cb);
    if (this.status) cb(this.status);
    return () => this.statusListeners.delete(cb);
  }

  public onConnection(cb: ConnectionListener): () => void {
    this.connListeners.add(cb);
    cb(this.connState);
    return () => this.connListeners.delete(cb);
  }

  public onMicLevel(cb: MicLevelListener): () => void {
    this.micLevelListeners.add(cb);
    return () => this.micLevelListeners.delete(cb);
  }
}

export const goxlrClient = new GoXLRClient();
