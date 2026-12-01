import * as React from 'react';
import { Shield } from 'lucide-react';
import { cn } from '../../lib/utils';

export const NETDEFESA_LOGO_PATH = '/assets/aistudio/logo360_71db43f1';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export function BrandLogo({
  className,
  alt = 'Logo oficial NetDefesa',
}: BrandLogoProps) {
  const [failed, setFailed] = React.useState(false);

  if (failed) {
    return (
      <span
        className={cn(
          'flex items-center justify-center rounded-full bg-[#0f223d] border border-emerald-500/45 text-emerald-400 shrink-0',
          className
        )}
        aria-label={alt}
      >
        <Shield className="h-1/2 w-1/2" />
      </span>
    );
  }

  return (
    <img
      src={NETDEFESA_LOGO_PATH}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn(
        'object-cover object-center shrink-0 select-none',
        className
      )}
    />
  );
}
