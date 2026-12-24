/** Where a fact comes from. Every spec points at one of these. */
export interface Source {
  title: string;
  url?: string;
}

export const SOURCES = {
  pressKit: {
    title: 'Mitsubishi 2015 Outlander Sport press kit',
    url: 'https://media.mitsubishicars.com/en-US/releases/2015-outlander-sport-press-kit',
  },
  trueDelta: {
    title: 'TrueDelta 2015 Outlander Sport specs',
    url: 'https://www.truedelta.com/Mitsubishi-Outlander-Sport/specs-977-2015&r=2',
  },
  iSeeCars: {
    title: 'iSeeCars 2015 Outlander Sport dimensions',
    url: 'https://www.iseecars.com/car/2015-mitsubishi-outlander_sport-dimensions',
  },
  engineSpecs: {
    title: 'engine-specs.net, Mitsubishi 4B11',
    url: 'https://www.engine-specs.net/mitsubishi/4b11.html',
  },
  motorReviewer: {
    title: 'MotorReviewer, Mitsubishi 4B11',
    url: 'https://www.motorreviewer.com/engine.php?engine_id=124',
  },
  shudderCampaign: {
    title: 'Mitsubishi service campaign SC-15-003REV (October 2016)',
    url: 'https://static.nhtsa.gov/odi/rcl/2016/RCRIT-16V563-4225.pdf',
  },
  shudderBulletin: {
    title: 'Mitsubishi bulletin TSB-20-23-001REV4 (March 2024)',
    url: 'https://static.nhtsa.gov/odi/tsbs/2024/MC-10252691-0001.pdf',
  },
  modelBulletin: {
    title: 'Mitsubishi bulletin TSB-15-00-002 (February 2015)',
    url: 'https://static.nhtsa.gov/odi/tsbs/2015/SB-10098873-0335.pdf',
  },
  recallHoses: {
    title: 'Safety recall SR-16-005, NHTSA 16V-548 (July 2016)',
    url: 'https://static.nhtsa.gov/odi/rcl/2016/RCLRPT-16V548-9399.pdf',
  },
  recallSwitch: {
    title: 'Safety recall SR-16-006, NHTSA 16V-563 (July 2016)',
    url: 'https://static.nhtsa.gov/odi/rcl/2016/RCLRPT-16V563-5583.PDF',
  },
  recallLookup: {
    title: 'NHTSA recall lookup by VIN',
    url: 'https://www.nhtsa.gov/recalls',
  },
  catalystGuide: {
    title: 'Samarins, how to diagnose catalyst efficiency codes',
    url: 'https://www.samarins.com/diagnose/p0420.html',
  },
  practice: { title: 'Common workshop practice, not a Mitsubishi document' },
  gearListings: {
    title: 'Gearbox and parts listings for the JF016E in other cars, not confirmed for this one',
  },
  estimate: { title: 'Estimate, not confirmed for this car' },
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;
