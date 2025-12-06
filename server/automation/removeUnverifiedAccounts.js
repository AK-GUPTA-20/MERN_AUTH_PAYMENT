import { User } from "../models/userModel.js";

export const removeUnverifiedAccounts = async () => {
  try {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const result = await User.deleteMany({
      accountVerified: false,
      createdAt: { $lt: oneHourAgo },
    });

    console.log(`✓ Automation: Found and deleted ${result.deletedCount} unverified accounts created before ${oneHourAgo.toISOString()}`);
    return result.deletedCount;
  } catch (error) {
    console.error("Error removing unverified accounts:", error);
    throw error;
  }
};