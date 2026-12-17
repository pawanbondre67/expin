import assert from 'node:assert/strict'
import {
  decideDriveSyncAction,
  DRIVE_SYNC_ALLOW,
  DRIVE_SYNC_CONFIRM_EMPTY,
  DRIVE_SYNC_CONFIRM_OVERWRITE,
  DRIVE_SYNC_CONFIRM_UNREADABLE,
} from '../src/utils/driveSyncDecision.js'

const empty = { expenses: 0, friends: 0, transactions: 0, recurring: 0 }
const entries = (expenses = 0, friends = 0) => ({
  expenses,
  friends,
  transactions: friends,
  recurring: 0,
})

const now = '2026-12-17T10:00:00.000Z'
const minutesAfter = (iso, minutes) =>
  new Date(new Date(iso).getTime() + minutes * 60_000).toISOString()

const decide = (overrides) =>
  decideDriveSyncAction({
    localCounts: empty,
    remoteCounts: empty,
    remoteModifiedTime: now,
    lastDriveBackupAt: now,
    ...overrides,
  })

// Both sides empty: nothing can be lost.
assert.equal(decide({}), DRIVE_SYNC_ALLOW)

// An unreadable cloud copy must always ask before uploading.
assert.equal(
  decide({
    localCounts: entries(2),
    remoteCounts: entries(2),
    remoteUnreadable: true,
  }),
  DRIVE_SYNC_CONFIRM_UNREADABLE,
)

// Empty device versus a non-empty cloud backup.
assert.equal(
  decide({ localCounts: empty, remoteCounts: entries(3, 2) }),
  DRIVE_SYNC_CONFIRM_EMPTY,
)

// Normal same-device sync: the cloud file is the one we just wrote.
assert.equal(
  decide({
    localCounts: entries(3),
    remoteCounts: entries(3),
    lastDriveBackupAt: minutesAfter(now, 1),
  }),
  DRIVE_SYNC_ALLOW,
)

// Small clock skew between Google and the device does not cause prompts.
assert.equal(
  decide({
    localCounts: entries(3),
    remoteCounts: entries(3),
    remoteModifiedTime: minutesAfter(now, 2),
  }),
  DRIVE_SYNC_ALLOW,
)

// Another device wrote after our last sync (even same counts), ask first.
assert.equal(
  decide({
    localCounts: entries(3),
    remoteCounts: entries(3),
    remoteModifiedTime: minutesAfter(now, 6),
  }),
  DRIVE_SYNC_CONFIRM_OVERWRITE,
)

// Remote has more rows: never replace it silently, even if its timestamp is
// older than our local clock says.
assert.equal(
  decide({
    localCounts: entries(1),
    remoteCounts: entries(5),
    lastDriveBackupAt: minutesAfter(now, 10),
  }),
  DRIVE_SYNC_CONFIRM_OVERWRITE,
)

// Local has more rows than an older cloud copy: a straight increase uploads.
assert.equal(
  decide({
    localCounts: entries(5),
    remoteCounts: entries(1),
    lastDriveBackupAt: minutesAfter(now, 10),
  }),
  DRIVE_SYNC_ALLOW,
)

// Fresh device with the same shape as the cloud copy: safe to overwrite.
assert.equal(
  decide({
    localCounts: entries(2),
    remoteCounts: entries(2),
    lastDriveBackupAt: null,
  }),
  DRIVE_SYNC_ALLOW,
)

// Fresh device with a different shape: ask before replacing the cloud copy.
assert.equal(
  decide({
    localCounts: { expenses: 2, friends: 0, transactions: 0, recurring: 0 },
    remoteCounts: { expenses: 1, friends: 1, transactions: 1, recurring: 0 },
    lastDriveBackupAt: null,
  }),
  DRIVE_SYNC_CONFIRM_OVERWRITE,
)

// Fresh device, empty cloud file, local data: upload without a prompt.
assert.equal(
  decide({
    localCounts: entries(2),
    remoteCounts: empty,
    lastDriveBackupAt: null,
  }),
  DRIVE_SYNC_ALLOW,
)

// Another device synced an empty backup after our last sync: warn before
// uploading local data over the (now empty) cloud copy.
assert.equal(
  decide({
    localCounts: entries(2),
    remoteCounts: empty,
    remoteModifiedTime: minutesAfter(now, 10),
  }),
  DRIVE_SYNC_CONFIRM_OVERWRITE,
)

// Boundary of the clock-skew tolerance (5 minutes).
assert.equal(
  decide({
    localCounts: entries(1),
    remoteCounts: entries(1),
    remoteModifiedTime: minutesAfter(now, 5),
  }),
  DRIVE_SYNC_ALLOW,
)
assert.equal(
  decide({
    localCounts: entries(1),
    remoteCounts: entries(1),
    remoteModifiedTime: minutesAfter(now, 6),
  }),
  DRIVE_SYNC_CONFIRM_OVERWRITE,
)

console.log('Drive sync decision tests passed')
