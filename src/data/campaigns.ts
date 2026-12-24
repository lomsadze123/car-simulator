import type { SourceId } from './sources';

/** The reports list 22 states and Washington D.C. */
const SALT =
  'Only if it was ever registered in a state with salted winter roads: CT, DE, IL, IN, IA, KY, ME, MD, MA, MI, MN, MO, NH, NJ, NY, OH, PA, RI, VT, VA, WV, WI or Washington D.C.';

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
    id: 'SR-18-002',
    name: 'Safety recall: rear brakes and parking brake',
    from: '2012-07-20',
    to: '2015-11-25',
    source: 'recallCaliper',
  },
  {
    id: 'SR-20-003',
    name: 'Safety recall: rusty front cross member',
    from: '2010-09-02',
    to: '2016-05-10',
    source: 'recallCrossMember',
    only: SALT,
  },
  {
    id: 'SR-21-001',
    name: 'Safety recall: rusty front cross member, more cars',
    from: '2012-07-20',
    to: '2015-01-29',
    source: 'recallCrossMember2',
    only: SALT,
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
  only?: string;
}[];
