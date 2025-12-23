type EventCallback = () => void;

class EventEmitter {
    private listeners: Record<string, Set<EventCallback>> = {};

    on(event: string, callback: EventCallback) {
        if (!this.listeners[event]) {
            this.listeners[event] = new Set();
        }
        this.listeners[event].add(callback);

        // Return unsubscribe function
        return () => {
            this.listeners[event].delete(callback);
        };
    }

    emit(event: string) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => {
                try {
                    callback();
                } catch (error) {
                    console.error(`Error in event listener for ${event}:`, error);
                }
            });
        }
    }
}

export const events = new EventEmitter();

export const REFRESH_EVENTS = {
    ITEMS: 'items_changed',
    DOCUMENTS: 'documents_changed',
    PROFILE: 'profile_changed',
    DASHBOARD: 'dashboard_changed',
} as const;
