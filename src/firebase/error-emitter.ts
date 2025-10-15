// A simple, generic event emitter.
// This is used to decouple the error source (e.g., a data-fetching hook)
// from the error handler (e.g., a global error boundary or logging service).

type Listener<T> = (data: T) => void;

class EventEmitter<TEventMap> {
  private listeners: { [K in keyof TEventMap]?: Listener<TEventMap[K]>[] } = {};

  on<K extends keyof TEventMap>(event: K, listener: Listener<TEventMap[K]>) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(listener);
  }

  off<K extends keyof TEventMap>(event: K, listener: Listener<TEventMap[K]>) {
    if (!this.listeners[event]) {
      return;
    }
    this.listeners[event] = this.listeners[event]!.filter(
      (l) => l !== listener
    );
  }

  emit<K extends keyof TEventMap>(event: K, data: TEventMap[K]) {
    if (!this.listeners[event]) {
      return;
    }
    this.listeners[event]!.forEach((listener) => listener(data));
  }
}

// Define the event map for our app's error emitter.
// This ensures type safety when emitting and listening for events.
interface AppErrorEvents {
  'permission-error': Error; // We can make this more specific, e.g., FirestorePermissionError
}

// Create and export a single, app-wide instance of the error emitter.
export const errorEmitter = new EventEmitter<AppErrorEvents>();
