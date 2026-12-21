export type OwnerCaller = {
  kind: "person" | "key";
  userId?: number;
  ownerUserId?: number;
};

// The person who published this app. Public visitors cannot claim this role.
export const PUBLISHER_USER_ID = 403448231;

export function callerOwnerId(identity: OwnerCaller): number | null {
  if (identity.kind === "person") {
    return typeof identity.userId === "number" && identity.userId > 0 ? identity.userId : null;
  }
  if (identity.kind === "key") {
    return typeof identity.ownerUserId === "number" && identity.ownerUserId > 0 ? identity.ownerUserId : null;
  }
  return null;
}

export function mayViewAdmin(input: {
  localPreview: boolean;
  kind: "person" | "key";
  callerId: number | null;
}): boolean {
  if (input.localPreview && input.kind === "person") return true;
  return input.callerId != null && input.callerId === PUBLISHER_USER_ID;
}
