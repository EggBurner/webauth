import Image from "next/image";

/*
  WebAuth logo, served from /public/brand. Use the on-dark files on ink
  backgrounds. SVGs skip the image optimizer automatically.
*/

const LOGO_RATIO = 6037 / 1390; // viewBox of webauth-logo.svg

export function Logo({
  height = 28,
  onDark = false,
  className = "",
  priority = false,
}: {
  height?: number;
  onDark?: boolean;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={onDark ? "/brand/webauth-logo-on-dark.svg" : "/brand/webauth-logo.svg"}
      alt="WebAuth"
      width={Math.round(height * LOGO_RATIO)}
      height={height}
      priority={priority}
      className={`block shrink-0 ${className}`}
    />
  );
}

export function LogoMark({
  size = 24,
  onDark = false,
  className = "",
}: {
  size?: number;
  onDark?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={onDark ? "/brand/webauth-mark-on-dark.svg" : "/brand/webauth-mark.svg"}
      alt="WebAuth"
      width={size}
      height={size}
      className={`block shrink-0 ${className}`}
    />
  );
}
