import { SOURCES, type Source, type SourceId } from '../data/sources';

export function SourceLink({ id }: { id: SourceId }) {
  const { title, url }: Source = SOURCES[id];
  if (!url) return title;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {title}
    </a>
  );
}
