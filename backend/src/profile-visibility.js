"use strict";

const publicProfile = (profile, user) => ({
  username: profile.username, displayName: user.name,
  educationTrack: user.educationTrack, institutionName: user.institutionName,
  department: user.department || user.programme || "General",
  programme: user.programme || (String(user.educationTrack || "").toUpperCase() === "HIGHER" ? user.department : null),
  studyLevel: user.studyLevel, bio: profile.bio,
  bestSubject: profile.bestSubject, interests: profile.interests || [],
  avatarUrl: profile.visibility === "PUBLIC" ? profile.avatarUrl : null,
  coverUrl: profile.visibility === "PUBLIC" ? profile.coverUrl : null,
  visibility: profile.visibility
});

const ownProfile = profile => profile ? {
  username: profile.username,
  avatarUrl: profile.avatarUrl
} : null;

module.exports = { publicProfile, ownProfile };
