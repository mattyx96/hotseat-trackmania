import type { FormEventHandler, ReactNode } from 'react';
import { Panel, Text } from 'nebula-ds-react-library';

interface CardProps {
  title: string;
  subtitle?: string;
  headerActions?: ReactNode;
  footerActions?: ReactNode;
  footerAlign?: 'left' | 'right';
  outline?: '700' | '500' | '200' | '50';
  surface?: 'default' | 'subtle' | 'elevated';
  as?: 'div' | 'section' | 'article' | 'form';
  onSubmit?: FormEventHandler<HTMLFormElement>;
  className?: string;
  children: ReactNode;
}

/** Sculpted Nebula `Panel` using the native title, header, and footer action bays. */
export function Card({
  title,
  subtitle,
  headerActions,
  footerActions,
  footerAlign,
  outline = '200',
  surface = 'default',
  as,
  onSubmit,
  className,
  children,
}: CardProps) {
  return (
    <Panel
      surface={surface}
      outline={outline}
      title={title}
      headerActions={headerActions}
      footerActions={footerActions}
      footerAlign={footerAlign}
      as={as}
      onSubmit={onSubmit}
      className={className ? `hs-card ${className}` : 'hs-card'}
    >
      {subtitle ? (
        <Text component="p" variant="body4" className="hs-muted">
          {subtitle}
        </Text>
      ) : null}
      {children}
    </Panel>
  );
}
