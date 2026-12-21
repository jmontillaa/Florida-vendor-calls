import { callerOwnerId, mayViewAdmin } from "../src/lib/owner-access.ts";

function assert(condition, message) {
  if (!condition) {
    console.error(`FAIL ${message}`);
    process.exitCode = 1;
  } else {
    console.log(`ok ${message}`);
  }
}

assert(callerOwnerId({ kind: "person", userId: 42 }) === 42, "person user id");
assert(callerOwnerId({ kind: "person", userId: 0 }) === null, "simulated person has no owner id");
assert(callerOwnerId({ kind: "key", ownerUserId: 42 }) === 42, "personal key owner id");
assert(callerOwnerId({ kind: "key" }) === null, "team key has no owner user id");

assert(
  mayViewAdmin({ localPreview: true, kind: "person", callerId: null }),
  "local preview person can open admin",
);
assert(
  mayViewAdmin({ localPreview: false, kind: "person", callerId: 403448231 }),
  "publisher can open admin",
);
assert(
  !mayViewAdmin({ localPreview: false, kind: "person", callerId: 99 }),
  "signed-in non-owner is blocked",
);
assert(
  !mayViewAdmin({ localPreview: false, kind: "person", callerId: null }),
  "unidentified visitor is blocked",
);
assert(
  mayViewAdmin({ localPreview: false, kind: "key", callerId: 403448231 }),
  "publisher personal key can open admin",
);
assert(
  !mayViewAdmin({ localPreview: false, kind: "key", callerId: 7 }),
  "another person's key is blocked",
);
assert(
  !mayViewAdmin({ localPreview: false, kind: "key", callerId: null }),
  "team key is blocked",
);

if (process.exitCode) {
  process.exit(process.exitCode);
}
console.log("owner access checks passed");
