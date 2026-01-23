import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { consume } from '@elemetry/context';
import { counterContext, type CounterData } from './counter-context.js';

/**
 * Child component that CONSUMES and DISPLAYS the counter context.
 * 
 * This component reads the context value provided by an ancestor
 * and displays it. It automatically updates when the context changes.
 */
@customElement('counter-display')
export class CounterDisplay extends LitElement {
  static styles = css`
    :host {
      display: block;
      background: #f5f5f5;
      border-radius: 12px;
      padding: 20px;
    }

    .header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
    }

    .badge {
      background: #2196f3;
      color: white;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 12px;
      font-weight: 500;
    }

    h2 {
      margin: 0 0 8px 0;
      font-size: 14px;
      color: #666;
      font-weight: 500;
    }

    .counter-value {
      font-size: 64px;
      font-weight: 700;
      color: #1a1a2e;
      text-align: center;
      margin: 16px 0;
    }

    .label {
      text-align: center;
      color: #888;
      font-size: 14px;
    }
  `;

  /**
   * Consume the counter context from an ancestor provider.
   * This value updates automatically when the provider's value changes.
   */
  @consume(counterContext)
  accessor counterData: CounterData | undefined;

  render() {
    return html`
      <h2> Child component that consumes the context value </h2>
      <div class="counter-value">${this.counterData?.count ?? 0}</div>
      <div class="label">${this.counterData?.label ?? 'Loading...'}</div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'counter-display': CounterDisplay;
  }
}
