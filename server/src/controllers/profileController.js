import { User } from '../models/User.js';
import { serializeUser } from '../middleware/admin.js';
import { AppError } from '../middleware/error.js';

export async function updateProfile(req, res, next) {
  try {
    const {
      name,
      targetRole,
      preferredCities,
      education,
      experienceYears,
      skills,
    } = req.body;

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (targetRole !== undefined) updates.targetRole = targetRole;
    if (preferredCities !== undefined) {
      updates.preferredCities = [...new Set(preferredCities.map((c) => c.trim()).filter(Boolean))];
    }
    if (experienceYears !== undefined) updates.experienceYears = experienceYears;
    if (skills !== undefined) {
      updates.skills = [...new Set(skills.map((s) => s.trim()).filter(Boolean))];
    }
    if (education !== undefined) {
      updates.education = {
        degree: education.degree ?? req.user.education?.degree ?? '',
        university: education.university ?? req.user.education?.university ?? '',
        cgpa: education.cgpa ?? req.user.education?.cgpa,
        cgpaScale: education.cgpaScale ?? req.user.education?.cgpaScale ?? 4,
        graduationYear:
          education.graduationYear ?? req.user.education?.graduationYear,
      };
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      throw new AppError(404, 'User not found', 'NOT_FOUND');
    }

    res.json({ user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
}
