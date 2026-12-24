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
  hoseBulletin: {
    title: 'Recall bulletin SR-16-005 with drawings of all clamps (July 2016)',
    url: 'https://static.nhtsa.gov/odi/rcl/2016/RCRIT-16V548-7870.pdf',
  },
  recallSwitch: {
    title: 'Safety recall SR-16-006, NHTSA 16V-563 (July 2016)',
    url: 'https://static.nhtsa.gov/odi/rcl/2016/RCLRPT-16V563-5583.PDF',
  },
  recallCaliper: {
    title: 'Safety recall SR-18-002, NHTSA 18V-070 (January 2018)',
    url: 'https://static.nhtsa.gov/odi/rcl/2018/RCLRPT-18V070-7239.pdf',
  },
  caliperBulletin: {
    title: 'Recall parts bulletin BR-OU-01-18 for SR-18-002 (2018)',
    url: 'https://static.nhtsa.gov/odi/rcl/2018/RCMN-18V070-8744.pdf',
  },
  recallCrossMember: {
    title: 'Safety recall SR-20-003, NHTSA 20V-279 (May 2020)',
    url: 'https://static.nhtsa.gov/odi/rcl/2020/RCLRPT-20V279-9263.PDF',
  },
  recallCrossMember2: {
    title: 'Safety recall SR-21-001, NHTSA 21V-144 (March 2021)',
    url: 'https://static.nhtsa.gov/odi/rcl/2021/RCLRPT-21V144-6367.PDF',
  },
  steeringBulletin: {
    title: 'Mitsubishi bulletin TSB-14-37-003 on power steering, written for 2011 to 2014 cars',
    url: 'https://static.nhtsa.gov/odi/tsbs/2014/SB-10056302-8220.pdf',
  },
  fuseTable: {
    title: 'Fuse table for the ASX and Outlander Sport on car-box.info. Compare it with your lid',
    url: 'https://car-box.info/mitsubishi/asx/2010-2021.html',
  },
  blowerRecall: {
    title: 'Safety recall SR-15-003 for 2011 cars, with a drawing of the cabin fan',
    url: 'https://static.nhtsa.gov/odi/rcl/2015/RCRIT-15V233-9302.pdf',
  },
  coldTalk: {
    title: 'Mitsubishi Tech Talk, June 2014: A/C that does not blow cold, 2013 and 2014 cars',
    url: 'https://static.nhtsa.gov/odi/tsbs/2014/MC-10170653-0001.pdf',
  },
  edmunds: {
    title: 'Edmunds 2015 Outlander Sport specs',
    url: 'https://www.edmunds.com/mitsubishi/outlander-sport/2015/features-specs',
  },
  fluidStandard: {
    title: 'US safety standard 116 for brake fluids (49 CFR 571.116)',
    url: 'https://www.law.cornell.edu/cfr/text/49/571.116',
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
  brakeListings: {
    title: 'Brake disc listings for this model, not confirmed for this car',
  },
  compressorListing: {
    title: 'Compressor listing for the ASX from 2010, not confirmed for this car',
  },
  estimate: { title: 'Estimate, not confirmed for this car' },
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;
