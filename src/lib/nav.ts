import { router } from 'expo-router';

import type { Portion } from './engine';

/** Open the reader on one or more portions, optionally starting at a given page. */
export function openPortions(portions: Portion[], startPage?: number) {
  if (portions.length === 0) return;
  router.push({
    pathname: '/reader',
    params: {
      from: Math.min(...portions.map((p) => p.firstPage)),
      to: Math.max(...portions.map((p) => p.lastPage)),
      ids: portions.map((p) => p.id).join(','),
      start: startPage ?? portions[0].firstPage,
    },
  });
}

export const openPortion = (p: Portion) => openPortions([p]);
