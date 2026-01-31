/**
 * Function to determine if a value has changed
 */
export type HasChangedFunction<T> = (value: T, oldValue: T) => boolean;

/**
 * Default hasChanged function using strict inequality
 */
export const defaultHasChanged: HasChangedFunction<unknown> = (value, oldValue) => 
  !Object.is(value, oldValue);

/**
 * Options for creating a context
 */
export interface ContextOptions<T> {
  /** Optional initial value for the context */
  initialValue?: T;
  /** 
   * Function to determine if the value has changed.
   * Defaults to using Object.is() for comparison.
   * Return true if the value should be considered changed.
   */
  hasChanged?: HasChangedFunction<T>;
}

/**
 * Represents a context identifier with a name and optional initial value
 */
export class Context<T> {
  readonly __contextType!: T; // Type brand for type inference
  readonly hasChanged: HasChangedFunction<T>;

  constructor(
    public readonly name: string,
    public readonly initialValue?: T,
    hasChanged?: HasChangedFunction<T>
  ) {
    this.hasChanged = hasChanged ?? (defaultHasChanged as HasChangedFunction<T>);
  }
}

/**
 * Create a new context
 * @param name - Unique name for the context
 * @param options - Optional context options (initialValue and hasChanged)
 * @returns A new Context instance
 */
export function createContext<T>(name: string, options?: ContextOptions<T>): Context<T>;
/**
 * Create a new context
 * @param name - Unique name for the context
 * @param initialValue - Optional initial value
 * @returns A new Context instance
 * @deprecated Use options object instead: createContext(name, { initialValue })
 */
export function createContext<T>(name: string, initialValue?: T): Context<T>;
export function createContext<T>(
  name: string, 
  optionsOrInitialValue?: T | ContextOptions<T>
): Context<T> {
  // Check if second argument is an options object or a raw initial value
  if (optionsOrInitialValue && typeof optionsOrInitialValue === 'object' && 
      ('initialValue' in optionsOrInitialValue || 'hasChanged' in optionsOrInitialValue)) {
    const options = optionsOrInitialValue as ContextOptions<T>;
    return new Context(name, options.initialValue, options.hasChanged);
  }
  return new Context(name, optionsOrInitialValue as T | undefined);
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
    const oldValue = this._value;
    this._value = newValue;
    
    // Only notify if value has actually changed
    if (this._context.hasChanged(newValue, oldValue)) {
      this._notifySubscribers();
    }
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
      (this._host as unknown as { requestUpdate: () => void }).requestUpdate();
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
      // Provider's setValue already checks hasChanged
      this._provider.setValue(newValue);
    }
  }

  private _requestContext(subscribe: boolean): void {
    const event = new ContextRequestEvent<T>({
      context: this._context,
      callback: (value, provider) => {
        const oldValue = this._value;
        this._value = value;
        this._provider = provider;
        
        // Only trigger callback and update if value changed (or first time)
        const hasChanged = oldValue === undefined || 
          this._context.hasChanged(value, oldValue);
        
        if (hasChanged) {
          this._callback?.(value);
          
          // Trigger update on host if it's a Lit element
          if ('requestUpdate' in this._host) {
            (this._host as { requestUpdate: () => void }).requestUpdate();
          }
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
  // Use a WeakMap to store providers per element instance
  const providerMap = new WeakMap<HTMLElement, ContextProvider<T>>();
  
  return function <C extends HTMLElement>(
    target: ClassAccessorDecoratorTarget<C, T>,
    _contextInfo: ClassAccessorDecoratorContext<C, T>
  ): ClassAccessorDecoratorResult<C, T> {
    return {
      get(this: C): T {
        // Read from the provider's current value if it exists
        // This ensures we get the latest value even when updated by consumers
        const provider = providerMap.get(this);
        return provider?.value ?? target.get.call(this);
      },

      set(this: C, value: T): void {
        const provider = providerMap.get(this);
        const oldValue = provider?.value ?? target.get.call(this);
        
        // Only proceed if value has changed
        if (!context.hasChanged(value, oldValue)) {
          return;
        }
        
        target.set.call(this, value);
        
        if (!provider) {
          const newProvider = new ContextProvider(this, context, value);
          providerMap.set(this, newProvider);
        } else {
          provider.setValue(value);
        }
      },

      init(this: C, value: T): T {
        // Create the provider with initial value
        const provider = new ContextProvider(this, context, value);
        providerMap.set(this, provider);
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
  // Use a WeakMap to store consumers per element instance
  const consumerMap = new WeakMap<HTMLElement, ContextConsumer<T>>();
  
  return function <C extends HTMLElement>(
    target: ClassAccessorDecoratorTarget<C, T | undefined>,
    _contextInfo: ClassAccessorDecoratorContext<C, T | undefined>
  ): ClassAccessorDecoratorResult<C, T | undefined> {
    return {
      get(this: C): T | undefined {
        const consumer = consumerMap.get(this);
        return consumer?.value ?? target.get.call(this);
      },

      set(this: C, value: T | undefined): void {
        const consumer = consumerMap.get(this);
        const oldValue = consumer?.value ?? target.get.call(this);
        
        // Only proceed if value has changed (handle undefined case)
        if (value !== undefined && oldValue !== undefined) {
          if (!context.hasChanged(value, oldValue)) {
            return;
          }
        } else if (value === oldValue) {
          return;
        }
        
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
        // Create the consumer - need to defer until connected
        const element = this;
        
        // Use queueMicrotask to ensure element is in DOM
        queueMicrotask(() => {
          if (!consumerMap.has(element)) {
            const consumer = new ContextConsumer(element, context, {
              subscribe: true,
              callback: (newValue) => {
                // Only trigger update if value actually changed
                const currentValue = target.get.call(element);
                if (currentValue === undefined || context.hasChanged(newValue, currentValue)) {
                  if ('requestUpdate' in element) {
                    (element as { requestUpdate: () => void }).requestUpdate();
                  }
                }
              },
            });
            consumerMap.set(element, consumer);
          }
        });

        return value;
      },
    };
  };
}
