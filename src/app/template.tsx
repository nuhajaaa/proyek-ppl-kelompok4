import type { ReactNode } from 'react';
import { StudioMotionEngine } from '@/components/motion/MotionPrimitives';

export default function RootTemplate({ children }: { children: ReactNode }) {
  return (
    <div className="animate-page-enter">
      <StudioMotionEngine />
      {children}
    </div>
  );
}
