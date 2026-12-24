import type { SourceId } from './sources';

/** Mitsubishi campaigns for the 2015 Outlander Sport 2.0 with CVT, by production date. */
export const CAMPAIGNS = [
  {
    id: 'SR-16-005',
    name: 'Safety recall: CVT hose clamps',
    from: '2014-06-25',
    to: '2015-11-25',
    source: 'recallHoses',
  },
  {
    id: 'SR-16-006',
    name: 'Safety recall: hesitation, new CVT software',
    from: '2014-06-25',
    to: '2015-11-25',
    source: 'recallSwitch',
  },
  {
    id: 'SC-15-003',
    name: 'Service campaign: CVT shudder',
    from: '2014-06-25',
    to: '2015-09-14',
    source: 'shudderCampaign',
  },
] as const satisfies readonly {
  id: string;
  name: string;
  from: string;
  to: string;
  source: SourceId;
}[];
