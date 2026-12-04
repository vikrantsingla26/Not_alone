import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../modules/users/user.model.js';

export const seedDatabase = async (): Promise<void> => {
  try {
    console.log('🌱 Starting NotAlone database seeding...');
    await mongoose.connect(env.MONGODB_URI);

    // 1. Seed or update Super Admin from SUPER_ADMIN_EMAIL
    const superAdminEmail = env.SUPER_ADMIN_EMAIL.toLowerCase();
    let superAdmin = await User.findOne({ email: superAdminEmail });

    if (!superAdmin) {
      superAdmin = await User.create({
        name: 'TIET Campus Administrator',
        email: superAdminEmail,
        role: 'super_admin',
        bio: 'Official super administrator for NotAlone TIET Patiala.',
        interests: ['Community Building', 'Student Well-being', 'Campus Events'],
        preferredActivities: ['Coffee conversations', 'Cultural events'],
        onboardingCompleted: true,
        acceptedGuidelinesAt: new Date(),
        profileImage: {
          url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
          publicId: '',
        },
      });
      console.log(`✅ Super admin created: ${superAdminEmail}`);
    } else {
      superAdmin.role = 'super_admin';
      await superAdmin.save();
      console.log(`ℹ️ Super admin role verified for: ${superAdminEmail}`);
    }

    // 2. Seed Sample Campus Ambassadors (for dev only)
    if (env.NODE_ENV !== 'production') {
      const demoUsers = [
        {
          name: 'Aarav Sharma',
          email: 'asharma_be23@thapar.edu',
          role: 'ambassador',
          bio: '3rd year COE. Big fan of badminton, coding jams, and exploring Patiala dhabas!',
          interests: ['Badminton', 'AI & Machine Learning', 'Specialty Coffee', 'Rock Climbing'],
          preferredActivities: ['Sports', 'Coffee conversations', 'Food outings'],
          onboardingCompleted: true,
          acceptedGuidelinesAt: new Date(),
          profileImage: {
            url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
            publicId: '',
          },
        },
        {
          name: 'Meera Patel',
          email: 'mpatel_be24@thapar.edu',
          role: 'ambassador',
          bio: 'Hostel PG-resident. Organising evening library sessions and weekend music meetups.',
          interests: ['Acoustic Guitar', 'Philosophy', 'Fiction Books', 'Cycling'],
          preferredActivities: ['Study groups', 'Walking groups', 'Coffee conversations'],
          onboardingCompleted: true,
          acceptedGuidelinesAt: new Date(),
          profileImage: {
            url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80',
            publicId: '',
          },
        },
        {
          name: 'Kabir Verma',
          email: 'kverma_be25@thapar.edu',
          role: 'student',
          bio: 'First year fresher figuring out campus life. Let me know if anyone wants to grab coffee at COS!',
          interests: ['Board Games', 'UI/UX Design', 'Esports', 'Anime'],
          preferredActivities: ['Gaming', 'Coffee conversations', 'Movies'],
          onboardingCompleted: true,
          acceptedGuidelinesAt: new Date(),
          profileImage: {
            url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
            publicId: '',
          },
        },
      ];

      for (const demo of demoUsers) {
        const exists = await User.findOne({ email: demo.email });
        if (!exists) {
          await User.create(demo);
          console.log(`✅ Demo user seeded: ${demo.name} (${demo.email})`);
        }
      }
    }

    console.log('🎉 Seeding completed successfully.');
  } catch (err) {
    console.error('❌ Error during seeding:', err);
    throw err;
  } finally {
    await mongoose.disconnect();
  }
};

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
