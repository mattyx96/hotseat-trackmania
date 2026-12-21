import type { ReactNode } from 'react';
import { Panel, Text } from 'nebula-ds-react-library';

interface CardProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  outline?: '700' | '500' | '200' | '50';
  children: ReactNode;
}

/** Flat Nebula `Panel` with a consistent title/subtitle + actions header row. */
export function Card({ title, subtitle, actions, outline = '200', children }: CardProps) {
  return (
    <Panel flat surface="default" outline={outline} className="hs-card">
      <div className="hs-cardhead">
        <div className="hs-titleblock">
          <Text component="h2" variant="header5">
            {title}
          </Text>
          {subtitle ? (
            <Text component="span" variant="body4" className="hs-muted">
              {subtitle}
            </Text>
          ) : null}
        </div>
        {actions ? <div className="hs-cardhead__actions">{actions}</div> : null}
      </div>
      {children}
    </Panel>
  );
}
