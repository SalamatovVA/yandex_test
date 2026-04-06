import type { LogEvent } from '@introductory-assignment/common';
import { generateEvents, fetchJSON } from '@introductory-assignment/common';
import { BackendEnv } from '../pkg/env';
import { logger } from '../pkg/logger';

const backendEnv = BackendEnv.getInstance();
const POLL_INTERVAL_MS = backendEnv.pollIntervalMs;
const IS_BACKEND_ENABLED = backendEnv.isBackendEnabled;
const LOGS_API_URL = backendEnv.logsApiUrl;
const LOGS_API_AUTHORIZATION = backendEnv.logsApiAuthorization;

export interface LogsClientPoller {
    start: () => void;
    stop: () => void;
}

/**
 * Создаёт экземпляр поллера логов.
 * Запрашивает события из внешнего сервиса логов или генерирует замоканные.
 * onRecords(records) вызывается при получении новых записей.
 */
export function createLogsClient(onRecords: (records: LogEvent[]) => void): LogsClientPoller {
    let pollingTimer: ReturnType<typeof setInterval> | null = null;

    async function fetchEvents(): Promise<void> {
        if (!LOGS_API_URL) {
            logger.warn('LOGS_API_URL не задан');
            return;
        }

        try {
            const response = await fetchJSON(LOGS_API_URL, {
                method: 'GET',
                headers: LOGS_API_AUTHORIZATION ? { Authorization: LOGS_API_AUTHORIZATION } : {},
            });

            const events = response.success ? response.data : response;

            if (Array.isArray(events) && events.length > 0) {
                logger.info(`Получено ${events.length} событий из API`);
                onRecords(events);
            }
        } catch (err) {
            logger.error({ err }, 'Ошибка при запросе логов');
        }
    }

    function start(): void {
        if (pollingTimer !== null) return;

        if (!IS_BACKEND_ENABLED) {
            const emit = (): void => {
                const logs = generateEvents(30);
                onRecords(logs);
            };
            emit();
            pollingTimer = setInterval(emit, POLL_INTERVAL_MS);
            return;
        }

        logger.info('▶ Запуск генерации логов');
        fetchEvents();
        pollingTimer = setInterval(() => {
            fetchEvents();
        }, POLL_INTERVAL_MS);
    }

    function stop(): void {
        if (pollingTimer === null) return;

        logger.info('■ Остановка генерации логов (нет активных клиентов)');
        clearInterval(pollingTimer);
        pollingTimer = null;
    }

    return { start, stop };
}
