# @elemetry/context

A lightweight, type-safe context management library for web components. Built with TypeScript and designed to work seamlessly with Lit elements and standard web components.

## Features

- 🎯 **Type-safe**: Full TypeScript support with type inference
- 🪶 **Lightweight**: Zero dependencies
- 🔄 **Reactive**: Automatic updates when context values change
- 🎨 **Decorator support**: Clean API using decorators or programmatic API
- 🌳 **DOM-based**: Uses event bubbling for natural component tree communication
- ⚡ **Performance**: Smart change detection to minimize unnecessary updates

## Installation

```bash
npm install @elemetry/context
```

## Quick Start

### 1. Create a Context

First, define a context with its type:

```typescript
import { createContext } from '@elemetry/context';

interface User {
  name: string;
  email: string;
}

export const userContext = createContext<User>('user-context', {
  name: 'Guest',
  email: ''
});
```

### 2. Provide the Context

Use the `@provide` decorator to provide context values to child components:

```typescript
import { LitElement, html } from 'lit';
import { customElement } from 'lit/decorators.js';
import { provide } from '@elemetry/context';
import { userContext } from './contexts';

@customElement('my-app')
class MyApp extends LitElement {
  @provide(userContext)
  accessor user = { name: 'Alice', email: 'alice@example.com' };

  render() {
    return html`
      <div>
        <h1>Welcome, ${this.user.name}!</h1>
        <user-profile></user-profile>
      </div>
    `;
  }
}
```

### 3. Consume the Context

Use the `@consume` decorator to access context values in child components:

```typescript
import { LitElement, html } from 'lit';
import { customElement } from 'lit/decorators.js';
import { consume } from '@elemetry/context';
import { userContext, type User } from './contexts';

@customElement('user-profile')
class UserProfile extends LitElement {
  @consume(userContext)
  accessor user!: User;

  render() {
    return html`
      <div class="profile">
        <p>Name: ${this.user?.name}</p>
        <p>Email: ${this.user?.email}</p>
      </div>
    `;
  }
}
```

## API Reference

### `createContext<T>(name, options?)`

Creates a new context identifier.

**Parameters:**
- `name` (string): Unique identifier for the context
- `options` (object, optional):
  - `initialValue`: Default value for the context
  - `hasChanged`: Custom comparison function to determine if value has changed

**Returns:** A `Context<T>` instance

**Examples:**

```typescript
// Simple context with initial value
const themeContext = createContext<string>('theme', 'light');

// Context with options
const dataContext = createContext<Data>('data', {
  initialValue: { count: 0 },
  hasChanged: (newVal, oldVal) => newVal.count !== oldVal.count
});
```

### `@provide(context)`

Decorator that provides a context value to descendant elements. The decorated property becomes the source of truth for the context.

**Features:**
- Automatically notifies all consumers when the value changes
- Supports reactive updates
- Works with accessor properties

**Example:**

```typescript
@customElement('data-provider')
class DataProvider extends LitElement {
  @provide(dataContext)
  accessor data = { count: 0, label: 'Counter' };

  increment() {
    // Update triggers all consumers
    this.data = { ...this.data, count: this.data.count + 1 };
  }
}
```

### `@consume(context)`

Decorator that consumes a context value from an ancestor provider. The decorated property automatically updates when the provider's value changes.

**Features:**
- Automatically subscribes to context updates
- Bidirectional: setting the property updates the provider
- Triggers component re-render on changes

**Example:**

```typescript
@customElement('data-consumer')
class DataConsumer extends LitElement {
  @consume(dataContext)
  accessor data!: DataType;

  handleClick() {
    // This updates the value at the provider!
    this.data = { ...this.data, count: this.data.count + 1 };
  }

  render() {
    return html`<div>Count: ${this.data?.count}</div>`;
  }
}
```

### `ContextProvider<T>`

Programmatic API for providing context values. Use this when you need more control or can't use decorators.

**Constructor:**
```typescript
new ContextProvider(host: HTMLElement, context: Context<T>, initialValue?: T)
```

**Methods:**
- `setValue(value: T)`: Update the context value
- `disconnect()`: Clean up and remove event listeners

**Example:**

```typescript
class MyElement extends HTMLElement {
  private provider: ContextProvider<User>;

  constructor() {
    super();
    this.provider = new ContextProvider(
      this,
      userContext,
      { name: 'Bob', email: 'bob@example.com' }
    );
  }

  updateUser(user: User) {
    this.provider.setValue(user);
  }

  disconnectedCallback() {
    this.provider.disconnect();
  }
}
```

### `ContextConsumer<T>`

Programmatic API for consuming context values.

**Constructor:**
```typescript
new ContextConsumer(
  host: HTMLElement,
  context: Context<T>,
  options?: {
    subscribe?: boolean;
    callback?: (value: T) => void;
  }
)
```

**Properties:**
- `value`: Current context value
- `provider`: Reference to the provider instance

**Example:**

```typescript
class MyElement extends HTMLElement {
  private consumer: ContextConsumer<User>;

  constructor() {
    super();
    this.consumer = new ContextConsumer(this, userContext, {
      subscribe: true,
      callback: (user) => {
        console.log('User updated:', user);
        this.render();
      }
    });
  }

  render() {
    const user = this.consumer.value;
    this.innerHTML = `<div>${user?.name}</div>`;
  }
}
```

## Advanced Usage

### Custom Change Detection

Provide a custom `hasChanged` function to control when updates are triggered:

```typescript
interface DeepData {
  nested: {
    value: number;
  };
}

const dataContext = createContext<DeepData>('data', {
  initialValue: { nested: { value: 0 } },
  hasChanged: (newVal, oldVal) => {
    // Deep comparison for nested objects
    return newVal.nested.value !== oldVal.nested.value;
  }
});
```

### Multiple Contexts

Components can provide and consume multiple contexts:

```typescript
@customElement('multi-context')
class MultiContext extends LitElement {
  @provide(userContext)
  accessor user = { name: 'Alice', email: 'alice@example.com' };

  @provide(themeContext)
  accessor theme = 'dark';

  @consume(settingsContext)
  accessor settings!: Settings;
}
```

### Context Composition

Contexts can be nested and composed:

```typescript
@customElement('app-root')
class AppRoot extends LitElement {
  @provide(userContext)
  accessor user = getUser();

  render() {
    return html`
      <theme-provider>
        <user-profile></user-profile>
      </theme-provider>
    `;
  }
}

@customElement('theme-provider')
class ThemeProvider extends LitElement {
  @provide(themeContext)
  accessor theme = 'light';

  @consume(userContext)
  accessor user!: User;
}
```

## Best Practices

1. **Define contexts in separate files**: Keep context definitions in a dedicated file for easy imports
2. **Use TypeScript**: Leverage full type safety for better developer experience
3. **Initialize with defaults**: Always provide sensible default values
4. **Immutable updates**: Use spread operators or immutable patterns when updating context values
5. **Clean naming**: Use descriptive names ending with 'Context' for clarity

## Example: Counter Application

See the complete example in `examples/simple-counter/` for a full working application using @elemetry/context.

## Compatibility

- Works with Lit 2.x and 3.x
- Compatible with any web component framework that uses standard custom elements
- Requires decorators enabled in TypeScript config
- Modern browsers with support for custom events and class decorators

## TypeScript Configuration

Add to your `tsconfig.json`:

```json
{
  "compilerOptions": {
    "experimentalDecorators": false,
    "useDefineForClassFields": true,
    "target": "ES2022"
  }
}
```

## Development

For build and deployment instructions, see [BUILD.md](BUILD.md).

## License

MIT
