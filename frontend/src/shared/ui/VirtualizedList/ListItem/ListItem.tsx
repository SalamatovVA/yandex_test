import { memo, useEffect, useRef } from 'react';
import type { LogEvent, ParentNode } from '@introductory-assignment/common';
import styles from '../VirtualizedList.module.css';

interface ListItemProps {
    item: LogEvent;
    itemHeight: number;
    isExpanded: boolean;
    onToggleExpand: (itemId: string) => void;
    onRef: (el: HTMLDivElement | null) => void;
}

const MAX_PARENT_CHAIN_LENGTH = 100;

const ListItemComponent = ({
    item,
    itemHeight,
    isExpanded,

    onToggleExpand,
    onRef,
}: ListItemProps): JSX.Element => {
    const mountedExpanded = useRef(isExpanded);

    useEffect(() => {
        if (!isExpanded) {
            mountedExpanded.current = false;
        }
    }, [isExpanded]);

    const formatTimestamp = (timestamp: number): string => {
        return new Date(timestamp).toLocaleString('ru-RU');
    };

    // TODO: Реализовать функцию renderChain
    // Функция должна строить цепочку родительских элементов DOM для события
    // Пример: если кнопка находится внутри формы, которая внутри div, то результат: "button > form > div"
    // Ограничения:
    // - Максимум 30 элементов в цепочке
    // - Максимум 100 символов в итоговой строке (константа MAX_PARENT_CHAIN_LENGTH)
    // - Если цепочка длиннее 100 символов, обрезать её
    // - Защита от циклических ссылок (если родитель уже встречался, остановить обход)
    const renderChain = (item: LogEvent): string => {
        const chain: string[] = [];
        let current: ParentNode | null = item.parent;
        const visited = new Set<ParentNode>();

        chain.push(item.nodeName);

        while (current && chain.length <= 30) {
            if (visited.has(current)) {
                chain.push('...');
                break;
            }
            visited.add(current);

            chain.push(current.nodeName);

            current = current.parent;
        }

        let result = chain.join(' > ');

        if (result.length > MAX_PARENT_CHAIN_LENGTH) {
            result = result.slice(0, MAX_PARENT_CHAIN_LENGTH) + '...';
        }

        return result;
    };

    return (
        <div
            ref={onRef}
            className={styles.item}
            style={{
                minHeight: `${itemHeight}px`,
            }}
        >
            <div className={styles.itemContent}>
                <div
                    className={styles.itemHeader}
                    onClick={() => {
                        onToggleExpand(item.id);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(enter) => {
                        if (enter.key === 'Enter' || enter.key === ' ') {
                            enter.preventDefault();
                            onToggleExpand(item.id);
                        }
                    }}
                >
                    <div className={styles.columnExpand}>
                        <span className={styles.expandIcon}>{isExpanded ? '▼' : '▶'}</span>
                    </div>
                    <div className={styles.columnType}>
                        <span className={styles.eventType}>{item.event.type}</span>
                    </div>
                    <div className={styles.columnParent}>{renderChain(item)}</div>
                    <div className={styles.columnTimestamp}>
                        <span className={styles.timestamp}>{formatTimestamp(item.timestamp)}</span>
                    </div>
                </div>
            </div>
            {isExpanded && (
                <div className={styles.expandedContent}>
                    <pre>{JSON.stringify(item, null, 2)}</pre>
                </div>
            )}
        </div>
    );
};

export const ListItem = memo(ListItemComponent);
