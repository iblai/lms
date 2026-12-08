import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mock config
vi.mock('@/lib/config', () => ({
  config: {
    settings: {
      startPageEnabled: vi.fn(() => true),
    },
  },
}));

// Mock helpers
vi.mock('@/utils/helpers', () => ({
  getTenant: vi.fn(() => 'test-tenant'),
  getUserName: vi.fn(() => 'test-user'),
}));

// Mock useGetReportedSkillsQuery
vi.mock('@iblai/iblai-js/data-layer', () => ({
  useGetReportedSkillsQuery: vi.fn(() => ({
    isLoading: false,
    isError: false,
    error: null,
  })),
}));

// Mock redirect
const { mockRedirect } = vi.hoisted(() => ({ mockRedirect: vi.fn() }));
vi.mock('next/navigation', () => ({
  useParams: () => ({ tenant: 'test-tenant' }),
  redirect: mockRedirect,
}));

// Mock useTenantMetadata
vi.mock('@iblai/iblai-js/web-utils', () => ({
  useTenantMetadata: vi.fn(() => ({
    metadata: { enable_start_screen_display: true },
    isLoading: false,
    isError: false,
  })),
}));

// The app-level loader (SDK WorkspaceLoader behind a client wrapper).
vi.mock('@/components/app-loader', () => ({
  AppLoader: () => (
    <div role="status" aria-label="Loading your workspace…" data-testid="workspace-loader" />
  ),
}));

import Home from '../page';
import { useTenantMetadata } from '@iblai/iblai-js/web-utils';
// @ts-ignore
import { useGetReportedSkillsQuery } from '@iblai/iblai-js/data-layer';
import { config } from '@/lib/config';

describe('Home page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(config.settings.startPageEnabled).mockReturnValue(true);
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: { enable_start_screen_display: true },
      isLoading: false,
      isError: false,
    } as any);
    vi.mocked(useGetReportedSkillsQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
    } as any);
  });

  it('renders without crashing', () => {
    const { container } = render(<Home />);
    expect(container).toBeTruthy();
  });

  it('shows the app loader when metadata is loading', () => {
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: undefined,
      isLoading: true,
      isError: false,
    } as any);

    render(<Home />);

    expect(screen.getByTestId('workspace-loader')).toBeInTheDocument();
  });

  it('shows the app loader when reported skills are loading', () => {
    vi.mocked(useGetReportedSkillsQuery).mockReturnValue({
      isLoading: true,
      isError: false,
      error: null,
    } as any);

    render(<Home />);

    expect(screen.getByTestId('workspace-loader')).toBeInTheDocument();
  });

  it('shows the app loader when both metadata and skills are loading', () => {
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: undefined,
      isLoading: true,
      isError: false,
    } as any);
    vi.mocked(useGetReportedSkillsQuery).mockReturnValue({
      isLoading: true,
      isError: false,
      error: null,
    } as any);

    render(<Home />);

    expect(screen.getByTestId('workspace-loader')).toBeInTheDocument();
  });

  it('returns null when not loading', () => {
    render(<Home />);

    expect(screen.queryByTestId('workspace-loader')).not.toBeInTheDocument();
  });

  it('redirects to /home on metadata error', () => {
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: undefined,
      isLoading: false,
      isError: true,
    } as any);

    render(<Home />);

    expect(mockRedirect).toHaveBeenCalledWith('/platform/test-tenant/home');
  });

  it('redirects to /home when startPageEnabled is false', () => {
    vi.mocked(config.settings.startPageEnabled).mockReturnValue(false);
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: { enable_start_screen_display: true },
      isLoading: false,
      isError: false,
    } as any);

    render(<Home />);

    expect(mockRedirect).toHaveBeenCalledWith('/platform/test-tenant/home');
  });

  it('redirects to /home when enable_start_screen_display is false', () => {
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: { enable_start_screen_display: false },
      isLoading: false,
      isError: false,
    } as any);

    render(<Home />);

    expect(mockRedirect).toHaveBeenCalledWith('/platform/test-tenant/home');
  });

  it('redirects to /home when metadata is null', () => {
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: null,
      isLoading: false,
      isError: false,
    } as any);

    render(<Home />);

    expect(mockRedirect).toHaveBeenCalledWith('/platform/test-tenant/home');
  });

  it('redirects to /start when reported skills error has status 400', () => {
    vi.mocked(useGetReportedSkillsQuery).mockReturnValue({
      isLoading: false,
      isError: true,
      error: { status: 400 },
    } as any);

    render(<Home />);

    expect(mockRedirect).toHaveBeenCalledWith('/platform/test-tenant/start');
  });

  it('redirects to /home when reported skills error has non-400 status', () => {
    vi.mocked(useGetReportedSkillsQuery).mockReturnValue({
      isLoading: false,
      isError: true,
      error: { status: 500 },
    } as any);

    render(<Home />);

    expect(mockRedirect).toHaveBeenCalledWith('/platform/test-tenant/home');
  });

  it('redirects to /home when no error and skills not loading', () => {
    vi.mocked(useGetReportedSkillsQuery).mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
    } as any);

    render(<Home />);

    expect(mockRedirect).toHaveBeenCalledWith('/platform/test-tenant/home');
  });

  it('does not redirect when metadata is loading', () => {
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: undefined,
      isLoading: true,
      isError: false,
    } as any);

    render(<Home />);

    expect(mockRedirect).not.toHaveBeenCalled();
  });

  it('names the app loader for screen readers while loading', () => {
    vi.mocked(useTenantMetadata).mockReturnValue({
      metadata: undefined,
      isLoading: true,
      isError: false,
    } as any);

    render(<Home />);

    expect(screen.getByRole('status')).toHaveAccessibleName('Loading your workspace…');
  });
});
