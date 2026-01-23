# Hello World - Context Decorators Example

This example demonstrates how to use `@provide` and `@consume` decorators from `@elemetry/context` with Lit components.

## Key Feature Demonstrated

**Child components can modify context defined in parent components** by simply setting the consumed property.

```typescript
// In the child component:
@consume(counterContext)
accessor counterData: CounterData | undefined;

// To update the context (this propagates to the parent provider!):
this.counterData = { ...this.counterData, count: this.counterData.count + 1 };
```

## Project Structure

```
src/
├── counter-context.ts    # Defines the shared context
├── my-app.ts             # Parent component using @provide
├── counter-display.ts    # Child that reads context
├── counter-controls.ts   # Child that reads AND modifies context
└── main.ts               # Entry point
```

## How It Works

1. **`my-app`** (parent) uses `@provide(counterContext)` to provide a counter value
2. **`counter-display`** (child) uses `@consume(counterContext)` to display the value
3. **`counter-controls`** (child) uses `@consume(counterContext)` to both display AND modify the value

When `counter-controls` updates its `counterData` property, the change flows back to the provider in `my-app`, which then notifies all consumers (including `counter-display`).

## Running the Example

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
```

Then open http://localhost:5173 in your browser.

## Building

```bash
npm run build
npm run preview
```
