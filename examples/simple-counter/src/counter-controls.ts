import { LitElement, html, css } from 'lit';
import { customElement } from 'lit/decorators.js';
import { consume } from '@elemetry/context';
import { counterContext, type CounterData } from './counter-context.js';

/**
 * Child component that CONSUMES and MODIFIES the counter context.
 * 
 * This is the key demonstration: this child component can UPDATE the context
 * value by simply setting its consumed property. The change propagates back
 * to the provider and then to all other consumers.
 */
@customElement('counter-controls')
export class CounterControls extends LitElement {
  static styles = css`
    :host {
      display: block;
      background: #fff3e0;
      border: 1px solid #ffcc80;
      border-radius: 12px;
      padding: 20px;
    }

    .header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
    }

    .badge {
      background: #ff9800;
      color: white;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 12px;
      font-weight: 500;
    }

    h2 {
      margin: 0;
      font-size: 14px;
      color: #666;
      font-weight: 500;
    }

    .info {
      background: rgba(255, 152, 0, 0.1);
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 16px;
      font-size: 13px;
      color: #e65100;
    }

    .info code {
      background: rgba(0, 0, 0, 0.1);
      padding: 1px 4px;
      border-radius: 3px;
    }

    .controls {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    button {
      flex: 1;
      min-width: 100px;
      padding: 12px 20px;
      font-size: 16px;
      font-weight: 600;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: transform 0.1s, box-shadow 0.1s;
    }

    button:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    button:active {
      transform: translateY(0);
    }

    .decrement {
      background: #ef5350;
      color: white;
    }

    .increment {
      background: #66bb6a;
      color: white;
    }

    .reset {
      background: #42a5f5;
      color: white;
    }

    .label-input {
      width: 100%;
      margin-top: 16px;
    }

    .label-input label {
      display: block;
      font-size: 12px;
      color: #666;
      margin-bottom: 6px;
    }

    .label-input input {
      width: 100%;
      padding: 10px 12px;
      font-size: 14px;
      border: 2px solid #ddd;
      border-radius: 8px;
      box-sizing: border-box;
      transition: border-color 0.2s;
    }

    .label-input input:focus {
      outline: none;
      border-color: #ff9800;
    }
  `;

  /**
   * Consume the counter context from an ancestor provider.
   * 
   * KEY FEATURE: Setting this property will UPDATE the context at the provider!
   * This is different from Lit's built-in @consume which doesn't support mutation.
   */
  @consume(counterContext)
  accessor counterData: CounterData | undefined;

  /**
   * Increment the counter by modifying the context.
   * The change propagates to the parent provider and all other consumers.
   */
  private _increment() {
    if (this.counterData) {
      // Simply setting the property updates the context at the provider!
      this.counterData = {
        ...this.counterData,
        count: this.counterData.count + 1,
      };
    }
  }

  /**
   * Decrement the counter by modifying the context.
   */
  private _decrement() {
    if (this.counterData) {
      this.counterData = {
        ...this.counterData,
        count: this.counterData.count - 1,
      };
    }
  }

  /**
   * Reset the counter to zero.
   */
  private _reset() {
    if (this.counterData) {
      this.counterData = {
        ...this.counterData,
        count: 0,
      };
    }
  }

  /**
   * Update the label in the context.
   */
  private _updateLabel(e: Event) {
    const input = e.target as HTMLInputElement;
    if (this.counterData) {
      this.counterData = {
        ...this.counterData,
        label: input.value,
      };
    }
  }

  render() {
    return html`
      <h2> Child components that can MODIFY the context value </h2>
      <div class="info">
        ✨ This child component <strong>modifies</strong> the parent's context by 
        setting <code>this.counterData = newValue</code>
      </div>

      <div class="controls">
        <button class="decrement" @click=${this._decrement}>− Decrement</button>
        <button class="reset" @click=${this._reset}>Reset</button>
        <button class="increment" @click=${this._increment}>+ Increment</button>
      </div>

      <div class="label-input">
        <label>Edit Context Label:</label>
        <input 
          type="text" 
          .value=${this.counterData?.label ?? ''} 
          @input=${this._updateLabel}
          placeholder="Enter a label..."
        />
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'counter-controls': CounterControls;
  }
}
