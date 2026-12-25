import type { ReactNode } from 'react';
import { MobileTabTransition } from '@/components/MobileTabTransition';
import { StudioMotionEngine } from '@/components/motion/MotionPrimitives';

export default function RootTemplate({ children }: { children: ReactNode }) {
  return (
    <MobileTabTransition>
      <StudioMotionEngine />
      {children}
    </MobileTabTransition>
  );
}
