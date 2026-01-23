import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { provide } from '@elemetry/context';
import { counterContext, type CounterData } from './counter-context.js';

/**
 * Parent component that PROVIDES the counter context.
 * 
 * The @provide decorator makes the `counterData` property available
 * to all descendant components that consume the same context.
 */
@customElement('my-app')
export class MyApp extends LitElement {
  static styles = css`
    :host {
      display: block;
      background: white;
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
      min-width: 400px;
    }

    h1 {
      margin: 0 0 8px 0;
      color: #1a1a2e;
      font-size: 24px;
    }

    .description {
      color: #666;
      margin: 0 0 24px 0;
      font-size: 14px;
      line-height: 1.5;
    }

    .highlight {
      background: #f0f0ff;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 13px;
    }

    .components {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .provider-info {
      border-radius: 8px;
      padding: 12px 16px;
      font-size: 13px;
      color: #2e7d32;
    }

    .provider-info code {
      background: rgba(0, 0, 0, 0.1);
      padding: 2px 4px;
      border-radius: 3px;
    }

    .parent {
      position: relative;
      border: 2px solid #4a90e2;
      border-radius: 12px;
      padding: 24px;
      padding-top: 32px;
      background: #f0f7ff;
    }

    .parent::before {
      content: "PARENT";
      position: absolute;
      top: 8px;
      left: 12px;
      font-size: 11px;
      font-weight: 600;
      color: #4a90e2;
      letter-spacing: 0.5px;
    }

    .child {
      position: relative;
      border: 2px solid #52c41a;
      border-radius: 8px;
      padding: 16px;
      padding-top: 24px;
      background: #f6ffed;
    }

    .child::before {
      content: "CHILD";
      position: absolute;
      top: 6px;
      left: 10px;
      font-size: 10px;
      font-weight: 600;
      color: #52c41a;
      letter-spacing: 0.5px;
    }
  `;

  /**
   * This property PROVIDES the counter context to descendants.
   * Any child component using @consume(counterContext) will receive this value
   * and can also UPDATE it by setting their consumed property.
   */
  @provide(counterContext)
  accessor counterData: CounterData = {
    count: 0,
    label: 'Shared Counter',
  };

  render() {
    return html`
    <h1>Context Decorators Demo</h1>
    <div class="parent">
      <div class="provider-info">
        Parent component value: <code>{ count: ${this.counterData.count}, label: "${this.counterData.label}" }</code>
      </div>
      <div class="components">
        <counter-display class="child"></counter-display>        
        <counter-controls class="child"></counter-controls>
      </div>
    </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'my-app': MyApp;
  }
}
