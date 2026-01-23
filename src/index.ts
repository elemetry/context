/**
 * Represents a context identifier with a name and optional initial value
 */
export class Context<T> {
  readonly __contextType!: T; // Type brand for type inference

  constructor(
    public readonly name: string,
    public readonly initialValue?: T
  ) {}
}

/**
 * Create a new context
 * @param name - Unique name for the context
 * @param initialValue - Optional initial value
 * @returns A new Context instance
 */
export function createContext<T>(name: string, initialValue?: T): Context<T> {
  return new Context(name, initialValue);
}

/**
 * Event detail for context requests
 */
export interface ContextRequestEventDetail<T> {
  context: Context<T>;
  callback: (value: T, provider: ContextProvider<T>) => void;
  subscribe?: boolean;
}

/**
 * Custom event for requesting context
 */
export class ContextRequestEvent<T> extends Event {
  constructor(public readonly detail: ContextRequestEventDetail<T>) {
    super('context-request', { bubbles: true, composed: true });
  }
}

// Type for context callback
type ContextCallback<T> = (value: T, provider: ContextProvider<T>) => void;

// Type for subscription entry
interface Subscription<T> {
  callback: ContextCallback<T>;
}

/**
 * Provides a context value to descendant elements
 */
export class ContextProvider<T> {
  private _value: T;
  private _subscriptions: Set<Subscription<T>> = new Set();
  private _boundHandler: (event: Event) => void;

  constructor(
    private _host: HTMLElement,
    private _context: Context<T>,
    initialValue?: T
  ) {
    this._value = initialValue ?? _context.initialValue as T;
    this._boundHandler = this._handleContextRequest.bind(this);
    this._host.addEventListener('context-request', this._boundHandler);
  }

  get value(): T {
    return this._value;
  }

  set value(newValue: T) {
    this._value = newValue;
    this._notifySubscribers();
  }

  private _handleContextRequest(event: Event): void {
    const contextEvent = event as ContextRequestEvent<T>;
    if (contextEvent.detail.context.name !== this._context.name) {
      return;
    }

    event.stopPropagation();

    const { callback, subscribe } = contextEvent.detail;
    callback(this._value, this);

    if (subscribe) {
      const subscription: Subscription<T> = { callback };
      this._subscriptions.add(subscription);
    }
  }

  private _notifySubscribers(): void {
    for (const subscription of this._subscriptions) {
      subscription.callback(this._value, this);
    }
    
    // Trigger update on the provider host so it re-renders with the new value
    if ('requestUpdate' in this._host) {
      (this._host as { requestUpdate: () => void }).requestUpdate();
    }
  }

  /**
   * Update the context value and notify subscribers
   */
  setValue(value: T): void {
    this.value = value;
  }

  /**
   * Disconnect the provider and clean up
   */
  disconnect(): void {
    this._host.removeEventListener('context-request', this._boundHandler);
    this._subscriptions.clear();
  }
}

/**
 * Consumes a context value from an ancestor provider
 */
export class ContextConsumer<T> {
  private _value: T | undefined;
  private _provider: ContextProvider<T> | undefined;
  private _callback?: (value: T) => void;

  constructor(
    private _host: HTMLElement,
    private _context: Context<T>,
    options?: {
      subscribe?: boolean;
      callback?: (value: T) => void;
    }
  ) {
    this._callback = options?.callback;
    this._requestContext(options?.subscribe ?? true);
  }

  get value(): T | undefined {
    return this._value;
  }

  /**
   * Set the context value - this will update the provider
   */
  set value(newValue: T | undefined) {
    if (this._provider && newValue !== undefined) {
      this._provider.setValue(newValue);
    }
  }

  private _requestContext(subscribe: boolean): void {
    const event = new ContextRequestEvent<T>({
      context: this._context,
      callback: (value, provider) => {
        this._value = value;
        this._provider = provider;
        this._callback?.(value);
        
        // Trigger update on host if it's a Lit element
        if ('requestUpdate' in this._host) {
          (this._host as { requestUpdate: () => void }).requestUpdate();
        }
      },
      subscribe,
    });

    this._host.dispatchEvent(event);
  }

  /**
   * Get the provider instance if available
   */
  get provider(): ContextProvider<T> | undefined {
    return this._provider;
  }
}

// Symbol for storing context metadata on elements
const CONTEXT_PROVIDERS = Symbol('contextProviders');
const CONTEXT_CONSUMERS = Symbol('contextConsumers');

// Type for element with context storage
interface ElementWithContext extends HTMLElement {
  [CONTEXT_PROVIDERS]?: Map<string, ContextProvider<unknown>>;
  [CONTEXT_CONSUMERS]?: Map<string, ContextConsumer<unknown>>;
}

/**
 * Decorator that provides a context value from a property.
 * The property value will be provided to descendant consumers.
 * 
 * @example
 * ```ts
 * class MyProvider extends LitElement {
 *   @provide(myContext)
 *   accessor data = { count: 0 };
 * }
 * ```
 */
export function provide<T>(context: Context<T>) {
  return function <C extends ElementWithContext>(
    target: ClassAccessorDecoratorTarget<C, T>,
    _contextInfo: ClassAccessorDecoratorContext<C, T>
  ): ClassAccessorDecoratorResult<C, T> {
    return {
      get(this: C): T {
        // Read from the provider's current value if it exists
        // This ensures we get the latest value even when updated by consumers
        const providers = this[CONTEXT_PROVIDERS];
        const provider = providers?.get(context.name) as ContextProvider<T> | undefined;
        return provider?.value ?? target.get.call(this);
      },

      set(this: C, value: T): void {
        target.set.call(this, value);
        
        // Initialize providers map if needed
        if (!this[CONTEXT_PROVIDERS]) {
          this[CONTEXT_PROVIDERS] = new Map();
        }

        let provider = this[CONTEXT_PROVIDERS].get(context.name) as ContextProvider<T> | undefined;
        
        if (!provider) {
          provider = new ContextProvider(this, context, value);
          this[CONTEXT_PROVIDERS].set(context.name, provider as ContextProvider<unknown>);
        } else {
          provider.setValue(value);
        }
      },

      init(this: C, value: T): T {
        // Initialize providers map if needed
        if (!this[CONTEXT_PROVIDERS]) {
          this[CONTEXT_PROVIDERS] = new Map();
        }

        // Create the provider with initial value
        const provider = new ContextProvider(this, context, value);
        this[CONTEXT_PROVIDERS].set(context.name, provider as ContextProvider<unknown>);

        return value;
      },
    };
  };
}

/**
 * Decorator that consumes a context value and binds it to a property.
 * Setting the property will update the context value at the provider.
 * 
 * @example
 * ```ts
 * class MyConsumer extends LitElement {
 *   @consume(myContext)
 *   accessor data: DataType;
 *   
 *   updateData() {
 *     // This will update the value at the provider!
 *     this.data = { count: this.data.count + 1 };
 *   }
 * }
 * ```
 */
export function consume<T>(context: Context<T>) {
  return function <C extends ElementWithContext>(
    target: ClassAccessorDecoratorTarget<C, T | undefined>,
    _contextInfo: ClassAccessorDecoratorContext<C, T | undefined>
  ): ClassAccessorDecoratorResult<C, T | undefined> {
    return {
      get(this: C): T | undefined {
        const consumers = this[CONTEXT_CONSUMERS];
        const consumer = consumers?.get(context.name) as ContextConsumer<T> | undefined;
        return consumer?.value ?? target.get.call(this);
      },

      set(this: C, value: T | undefined): void {
        const consumers = this[CONTEXT_CONSUMERS];
        const consumer = consumers?.get(context.name) as ContextConsumer<T> | undefined;
        
        if (consumer) {
          // Setting the consumer's value will propagate to the provider
          consumer.value = value;
        }
        
        target.set.call(this, value);
        
        // Trigger update on host if it's a Lit element
        if ('requestUpdate' in this) {
          (this as { requestUpdate: () => void }).requestUpdate();
        }
      },

      init(this: C, value: T | undefined): T | undefined {
        // Initialize consumers map if needed
        if (!this[CONTEXT_CONSUMERS]) {
          this[CONTEXT_CONSUMERS] = new Map();
        }

        // Create the consumer - need to defer until connected
        const element = this;
        
        // Use queueMicrotask to ensure element is in DOM
        queueMicrotask(() => {
          if (!element[CONTEXT_CONSUMERS]!.has(context.name)) {
            const consumer = new ContextConsumer(element, context, {
              subscribe: true,
              callback: () => {
                if ('requestUpdate' in element) {
                  (element as { requestUpdate: () => void }).requestUpdate();
                }
              },
            });
            element[CONTEXT_CONSUMERS]!.set(context.name, consumer as ContextConsumer<unknown>);
          }
        });

        return value;
      },
    };
  };
}
