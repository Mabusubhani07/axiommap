import {
  Cpu,
  Database,
  FileCode2,
  GitFork,
  Globe,
  GraduationCap,
  HeartPulse,
} from 'lucide-react';
import type { ResearchSourceId } from '../../data/researchSources';

export function ResearchSourceIcon({
  sourceId,
  className = 'w-5 h-5',
}: {
  sourceId: ResearchSourceId;
  className?: string;
}) {
  switch (sourceId) {
    case 'google':
      return <Globe className={className} />;
    case 'ieee':
      return <Cpu className={className} />;
    case 'scholar':
      return <GraduationCap className={className} />;
    case 'arxiv':
      return <FileCode2 className={className} />;
    case 'semantic-scholar':
      return <GitFork className={className} />;
    case 'crossref':
      return <Database className={className} />;
    case 'pubmed':
      return <HeartPulse className={className} />;
  }
}
