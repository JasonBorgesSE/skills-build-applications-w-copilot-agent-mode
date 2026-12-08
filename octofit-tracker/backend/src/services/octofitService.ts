import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Activity input is required');
  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' || typeof teamId !== 'string'
    || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)
  ) throw httpError(400, 'A valid userId and teamId are required');
  if (typeof type !== 'string' || !type.trim()) throw httpError(400, 'Activity type is required');
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError(400, 'Minutes must be a positive number');
  }
  const [user, team] = await Promise.all([
    User.findById(userId),
    Team.findById(teamId),
  ]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');
  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input) || typeof input.name !== 'string' || !input.name.trim()) {
    throw httpError(400, 'Team name is required');
  }
  const mascot = typeof input.mascot === 'string' ? input.mascot : '';
  if (!mascot.trim()) throw httpError(400, 'Team mascot is required');
  if (input.members !== undefined && !Array.isArray(input.members)) {
    throw httpError(400, 'Team members must be an array');
  }
  const memberIds = Array.isArray(input.members) ? input.members : [];
  if (memberIds.some((id) => typeof id !== 'string' || !mongoose.isValidObjectId(id))) {
    throw httpError(400, 'Team members must contain valid user IDs');
  }
  for (const memberId of memberIds) {
    if (!await User.exists({ _id: memberId })) throw httpError(404, 'Team member not found');
  }
  const team = await Team.create({ name: input.name.trim(), mascot: mascot.trim(), members: memberIds });
  if (memberIds.length > 0) {
    await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  }
  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({
    _id: { $in: totals.map((entry) => entry._id) },
  }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));
  const entries = totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()) ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .filter((entry) => entry.teamName !== 'Unknown team')
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
  return entries;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.toLowerCase() }).lean();
  if (!user) throw httpError(404, 'User not found');
  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const type = recentActivity?.type?.toLowerCase();
  const focus = type === 'strength'
    ? 'strength'
    : type === 'run' || type === 'cycle' || type === 'walk'
      ? 'endurance'
      : String(user.fitnessGoal).toLowerCase();
  const workouts = await Workout.find().lean();
  const matching = workouts.find((workout) => workout.focus.toLowerCase() === focus);
  const first = matching ?? workouts[0];
  if (!first) throw httpError(404, 'No workouts available');
  const reason = recentActivity
    ? `Matches your recent ${recentActivity.type} activity and ${focus} goal`
    : `Matches your ${focus} fitness goal`;
  return [{ ...first, reason }];
}

export { User };
