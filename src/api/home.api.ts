/**
 * Feature API module for the home feed aggregate endpoint.
 */

import type { HomeFeed } from '../types';
import { apiFetch } from './client';

export function fetchHomeFeed(): Promise<HomeFeed> {
  return apiFetch<HomeFeed>('/api/home');
}
