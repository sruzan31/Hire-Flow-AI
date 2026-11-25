import { describe, it, expect } from 'vitest';
import { createApp } from './app.js';

describe('Hire Flow AI App Health Check', () => {
  it('creates the express application properly', () => {
    const app = createApp();
    expect(app).toBeDefined();
    expect(typeof app.listen).toBe('function');
  });
});
