import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { YouTubeLaunchPreview } from '../pages/YouTubeLaunchPreview';

describe('YouTube OS private launch preview', () => {
  it('shows the frozen module list and prevents real actions', () => {
    const html = renderToStaticMarkup(<YouTubeLaunchPreview />);
    expect(html).toContain('Yopiq staging');
    for (const name of ['Video Studio','AI Workflow Engine','President Panel','Creator Wallet · MCN','Platform Boundary','Creator Onboarding']) expect(html).toContain(name);
    expect(html).toContain('7/23');
    expect(html).toContain('70/30');
    expect(html).toContain('Funksiya hali faol emas');
    expect(html).toContain('disabled=""');
    expect(html).not.toContain('accounts.google.com');
    expect(html).not.toContain('checkout');
  });
});
