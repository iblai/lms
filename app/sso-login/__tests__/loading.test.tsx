import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

vi.mock('@iblai/iblai-js/web-containers', () => ({
  WorkspaceLoader: () => (
    <div role="status" aria-label="Loading your workspace…" data-testid="workspace-loader" />
  ),
}));

import SsoLoginLoading from '../loading';

describe('SsoLoginLoading', () => {
  it('shows the SDK workspace loader as a status named for screen readers', () => {
    render(<SsoLoginLoading />);
    expect(screen.getByRole('status', { name: 'Loading your workspace…' })).toBeInTheDocument();
  });
});
