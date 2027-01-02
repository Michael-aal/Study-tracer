"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { publicProfile, ownProfile } = require("../src/profile-visibility");

const user = { name: "Student", educationTrack: "SECONDARY" };
const profile = { username: "student", avatarUrl: "https://res.cloudinary.com/example/image/upload/avatar.jpg", coverUrl: "https://res.cloudinary.com/example/image/upload/cover.jpg", visibility: "PUBLIC" };

test("public profiles expose profile photos when visibility is public", () => {
  const result = publicProfile(profile, user);
  assert.equal(result.avatarUrl, profile.avatarUrl);
  assert.equal(result.coverUrl, profile.coverUrl);
});

test("private profiles never expose profile photos to other API consumers", () => {
  const result = publicProfile({ ...profile, visibility: "PRIVATE" }, user);
  assert.equal(result.avatarUrl, null);
  assert.equal(result.coverUrl, null);
});

test("the signed-in account can receive its own avatar despite profile privacy", () => {
  assert.deepEqual(ownProfile({ ...profile, visibility: "PRIVATE" }), {
    username: profile.username,
    avatarUrl: profile.avatarUrl
  });

  test("public profile exposes department with legacy programme fallback", () => {
    assert.equal(publicProfile(profile, { ...user, department: "Science" }).department, "Science");
    assert.equal(publicProfile(profile, { ...user, educationTrack: "HIGHER", programme: "Computer Science" }).department, "Computer Science");
  });
});
