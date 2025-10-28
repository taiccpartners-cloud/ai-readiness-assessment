// lucide-react.d.ts
declare module 'lucide-react' {
  import { SVGProps, FC } from 'react';

  // Define a generic type for any Lucide icon
  export type LucideIcon = FC<SVGProps<SVGSVGElement> & { size?: number | string }>;

  // Explicitly declare the icons used in the project
  export const LogIn: LucideIcon;
  export const ArrowRight: LucideIcon;
  export const Mail: LucideIcon;
  export const Sun: LucideIcon;
  export const Moon: LucideIcon;
  export const LogOut: LucideIcon;
  export const Download: LucideIcon;
  export const RefreshCw: LucideIcon;
  export const Loader2: LucideIcon;
  // Add any other icons you use here
}
