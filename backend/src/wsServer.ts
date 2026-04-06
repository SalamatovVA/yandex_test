import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'node:http';
import { parseFilterQuery, matchesFilter } from '@introductory-assignment/common';
import type { FilterNode } from '@introductory-assignment/common';
import type { LogEvent } from '@introductory-assignment/common';
import { createLogsClient } from './clients/createLogsClient';
import { logger } from './pkg/logger';

function truncateToBytes(str: string, maxBytes: number): string {
    const buf = Buffer.from(str, 'utf8');
    if (buf.length <= maxBytes) return str;
    return buf
        .subarray(0, maxBytes)
        .toString('utf8')
        .replace(/\uFFFD$/, '');
}

interface ClientState {
    filter: FilterNode | null;
}

export function attachWebSocketServer(server: import('node:http').Server): {
    wss: WebSocketServer;
    poller: ReturnType<typeof createLogsClient>;
} {
    const wss = new WebSocketServer({ server });
    const clients = new Map<WebSocket, ClientState>();

    function sendRecords(records: LogEvent[]): void {
        for (const [client, clientState] of clients) {
            if (client.readyState !== WebSocket.OPEN) continue;

            let filteredRecords: LogEvent[];
            if (clientState.filter) {
                filteredRecords = records.filter((event) => {
                    const eventAsRecord = event as unknown as Record<string, unknown>;
                    return matchesFilter(eventAsRecord, clientState.filter);
                });
            } else {
                filteredRecords = records;
            }
            if (filteredRecords.length > 0) {
                client.send(JSON.stringify(filteredRecords));
            }
        }
    }

    const poller = createLogsClient((records: LogEvent[]) => {
        sendRecords(records);
        logger.info({ clients: clients.size }, '→ Отправлено клиентам');
    });

    function onClientDisconnect(ws: WebSocket, address: string | undefined): void {
        clients.delete(ws);
        logger.info({ address, clients: clients.size }, '- Клиент отключился');

        if (clients.size === 0) {
            poller.stop();
        }
    }

    wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
        const address = req.socket.remoteAddress;
        let filterNode: FilterNode | null = null;
        try {
            const url = new URL(req.url ?? '', `http://${req.headers.host ?? 'localhost'}`);
            const filterParam = url.searchParams.get('filter') ?? '';

            if (filterParam) {
                const result = parseFilterQuery(filterParam);
                if (result.success) {
                    filterNode = result.ast;
                } else {
                    ws.close(1008, truncateToBytes(result.error || 'Invalid filter', 123));
                    return;
                }
            }
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            ws.close(1008, truncateToBytes(message, 123));
            return;
        }

        clients.set(ws, { filter: filterNode });
        logger.info({ address, clients: clients.size }, '+ Клиент подключился');

        poller.start();

        ws.on('close', () => onClientDisconnect(ws, address));
        ws.on('error', (err: Error) => {
            logger.error({ address, err: err.message }, 'Ошибка WebSocket клиента');
            onClientDisconnect(ws, address);
        });
    });

    return { wss, poller };
}
