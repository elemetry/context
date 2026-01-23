import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  Context,
  createContext,
  ContextProvider,
  ContextConsumer,
  ContextRequestEvent,
} from './index';

describe('Context', () => {
  it('should create a context with a name', () => {
    const ctx = new Context<string>('test-context');
    expect(ctx.name).toBe('test-context');
    expect(ctx.initialValue).toBeUndefined();
  });

  it('should create a context with an initial value', () => {
    const ctx = new Context<number>('counter', 42);
    expect(ctx.name).toBe('counter');
    expect(ctx.initialValue).toBe(42);
  });
});

describe('createContext', () => {
  it('should create a context using the helper function', () => {
    const ctx = createContext<{ count: number }>('data', { count: 0 });
    expect(ctx).toBeInstanceOf(Context);
    expect(ctx.name).toBe('data');
    expect(ctx.initialValue).toEqual({ count: 0 });
  });
});

describe('ContextRequestEvent', () => {
  it('should create a context request event', () => {
    const ctx = createContext<string>('test');
    const callback = () => {};
    
    const event = new ContextRequestEvent({
      context: ctx,
      callback,
      subscribe: true,
    });

    expect(event.type).toBe('context-request');
    expect(event.bubbles).toBe(true);
    expect(event.composed).toBe(true);
    expect(event.detail.context).toBe(ctx);
    expect(event.detail.subscribe).toBe(true);
  });
});

describe('ContextProvider', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  it('should create a provider with initial value', () => {
    const ctx = createContext<number>('counter', 0);
    const provider = new ContextProvider(container, ctx, 10);
    
    expect(provider.value).toBe(10);
  });

  it('should use context initial value if not provided', () => {
    const ctx = createContext<number>('counter', 42);
    const provider = new ContextProvider(container, ctx);
    
    expect(provider.value).toBe(42);
  });

  it('should update value and notify subscribers', () => {
    const ctx = createContext<number>('counter', 0);
    const provider = new ContextProvider(container, ctx, 0);
    
    let receivedValue = 0;
    let callCount = 0;

    // Create a child element to dispatch the context request from
    const child = document.createElement('div');
    container.appendChild(child);

    // Subscribe to context
    child.dispatchEvent(
      new ContextRequestEvent({
        context: ctx,
        callback: (value) => {
          receivedValue = value;
          callCount++;
        },
        subscribe: true,
      })
    );

    // Initial callback should have been called
    expect(callCount).toBe(1);
    expect(receivedValue).toBe(0);

    // Update value
    provider.setValue(100);

    // Subscriber should be notified
    expect(callCount).toBe(2);
    expect(receivedValue).toBe(100);
  });

  it('should stop propagation for matching context requests', () => {
    const ctx = createContext<string>('theme', 'light');
    new ContextProvider(container, ctx, 'dark');

    const child = document.createElement('div');
    container.appendChild(child);

    let propagated = false;
    document.body.addEventListener('context-request', () => {
      propagated = true;
    });

    child.dispatchEvent(
      new ContextRequestEvent({
        context: ctx,
        callback: () => {},
        subscribe: false,
      })
    );

    expect(propagated).toBe(false);
  });

  it('should disconnect and clean up', () => {
    const ctx = createContext<number>('counter', 0);
    const provider = new ContextProvider(container, ctx, 0);

    const child = document.createElement('div');
    container.appendChild(child);

    let callCount = 0;
    child.dispatchEvent(
      new ContextRequestEvent({
        context: ctx,
        callback: () => {
          callCount++;
        },
        subscribe: true,
      })
    );

    expect(callCount).toBe(1);

    provider.disconnect();
    provider.setValue(99);

    // Should not receive update after disconnect
    expect(callCount).toBe(1);
  });
});

describe('ContextConsumer', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  it('should consume context from provider', () => {
    const ctx = createContext<string>('theme', 'light');
    new ContextProvider(container, ctx, 'dark');

    const child = document.createElement('div');
    container.appendChild(child);

    const consumer = new ContextConsumer(child, ctx);

    expect(consumer.value).toBe('dark');
  });

  it('should receive updates when provider value changes', async () => {
    const ctx = createContext<number>('counter', 0);
    const provider = new ContextProvider(container, ctx, 5);

    const child = document.createElement('div');
    container.appendChild(child);

    const consumer = new ContextConsumer(child, ctx, { subscribe: true });

    expect(consumer.value).toBe(5);

    provider.setValue(10);

    expect(consumer.value).toBe(10);
  });

  it('should update provider value when setting consumer value', () => {
    const ctx = createContext<number>('counter', 0);
    const provider = new ContextProvider(container, ctx, 0);

    const child = document.createElement('div');
    container.appendChild(child);

    const consumer = new ContextConsumer(child, ctx);

    // Set value through consumer
    consumer.value = 42;

    // Provider should be updated
    expect(provider.value).toBe(42);
    expect(consumer.value).toBe(42);
  });

  it('should call callback when value is received', () => {
    const ctx = createContext<string>('message');
    new ContextProvider(container, ctx, 'hello');

    const child = document.createElement('div');
    container.appendChild(child);

    let received: string | undefined;
    new ContextConsumer(child, ctx, {
      callback: (value) => {
        received = value;
      },
    });

    expect(received).toBe('hello');
  });

  it('should provide access to the provider instance', () => {
    const ctx = createContext<number>('counter', 0);
    const provider = new ContextProvider(container, ctx, 0);

    const child = document.createElement('div');
    container.appendChild(child);

    const consumer = new ContextConsumer(child, ctx);

    expect(consumer.provider).toBe(provider);
  });
});
