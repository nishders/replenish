'use client';

import { Button } from '@/components/ds/Button';
import { GITHUB_HREF } from '@/components/site/content';

// "see the case study": until the case study page exists, it opens nish's GitHub in a new tab.
export function CaseStudyButton() {
  return (
    <Button variant="outline" arrow quip="the only real thing here" onClick={() => window.open(GITHUB_HREF, '_blank', 'noopener')}>
      see the case study
    </Button>
  );
}
