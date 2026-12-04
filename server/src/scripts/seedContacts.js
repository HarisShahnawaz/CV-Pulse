import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Contact } from '../models/Contact.js';

// Clearly labelled development-only sample contacts using reserved example.com addresses.
const DEV_SAMPLE_CONTACTS = [
  {
    companyName: 'Lahore Web Craft (Dev Sample)',
    city: 'Lahore',
    hrEmail: 'careers.lahoreweb@example.com',
    website: 'https://example.com/lahore-web-craft',
    careersUrl: 'https://example.com/lahore-web-craft/careers',
    sourceUrl: 'https://example.com/lahore-web-craft/careers',
    roleTags: ['MERN Stack Developer', 'Frontend Developer', 'Software Engineer (Fresher)'],
    notes: '[DEV SAMPLE] Sample entry using example.com for local testing only.',
    status: 'active',
  },
  {
    companyName: 'Karachi Cloud Systems (Dev Sample)',
    city: 'Karachi',
    hrEmail: 'talent.karachicloud@example.com',
    website: 'https://example.com/karachi-cloud',
    careersUrl: 'https://example.com/karachi-cloud/jobs',
    sourceUrl: 'https://example.com/karachi-cloud/jobs',
    roleTags: ['Backend Developer', 'DevOps Engineer', 'Full Stack Developer'],
    notes: '[DEV SAMPLE] Sample entry using example.com for local testing only.',
    status: 'active',
  },
  {
    companyName: 'Islamabad Data Labs (Dev Sample)',
    city: 'Islamabad',
    hrEmail: 'hr.isbdatalabs@example.com',
    website: 'https://example.com/isb-data-labs',
    careersUrl: 'https://example.com/isb-data-labs/careers',
    sourceUrl: 'https://example.com/isb-data-labs/careers',
    roleTags: ['Data Analyst', 'Backend Developer'],
    notes: '[DEV SAMPLE] Sample entry using example.com for local testing only.',
    status: 'active',
  },
  {
    companyName: 'Rawalpindi App Studio (Dev Sample)',
    city: 'Rawalpindi',
    hrEmail: 'jobs.rwpapps@example.com',
    website: 'https://example.com/rwp-app-studio',
    careersUrl: 'https://example.com/rwp-app-studio/careers',
    sourceUrl: 'https://example.com/rwp-app-studio/careers',
    roleTags: ['Mobile App Developer', 'UI/UX Designer'],
    notes: '[DEV SAMPLE] Sample entry using example.com for local testing only.',
    status: 'active',
  },
  {
    companyName: 'Gulberg QA Solutions (Dev Sample)',
    city: 'Lahore',
    hrEmail: 'hiring.gulbergqa@example.com',
    website: 'https://example.com/gulberg-qa',
    careersUrl: 'https://example.com/gulberg-qa/jobs',
    sourceUrl: 'https://example.com/gulberg-qa/jobs',
    roleTags: ['QA / SQA Engineer', 'Software Engineer (Fresher)'],
    notes: '[DEV SAMPLE] Sample entry using example.com for local testing only.',
    status: 'active',
  },
  {
    companyName: 'Clifton Digital Hub (Dev Sample)',
    city: 'Karachi',
    hrEmail: 'recruiting.cliftonhub@example.com',
    website: 'https://example.com/clifton-digital',
    careersUrl: 'https://example.com/clifton-digital/careers',
    sourceUrl: 'https://example.com/clifton-digital/careers',
    roleTags: ['Frontend Developer', 'MERN Stack Developer', 'UI/UX Designer'],
    notes: '[DEV SAMPLE] Sample entry using example.com for local testing only.',
    status: 'active',
  },
];

async function runSeed() {
  if (env.NODE_ENV === 'production') {
    console.error('Refusing to run development seed script in production.');
    process.exit(1);
  }

  await connectDB(env.MONGO_URI);

  let created = 0;
  let skipped = 0;

  for (const entry of DEV_SAMPLE_CONTACTS) {
    const exists = await Contact.findOne({ hrEmail: entry.hrEmail });
    if (exists) {
      skipped += 1;
      continue;
    }
    await Contact.create({
      ...entry,
      lastVerifiedAt: new Date(),
    });
    created += 1;
  }

  console.log(`Dev sample contacts seed finished: ${created} created, ${skipped} already existed.`);
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
