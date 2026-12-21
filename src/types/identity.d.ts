declare module "*/cursor/identity.js" {
  type VerifiedIdentity = {
    verified: true;
    name: string;
    email: string;
    simulated?: boolean;
    kind: "person" | "key";
    userId?: number;
    ownerUserId?: number;
    appVisibility: "private" | "team" | "public";
    teamRole?: "admin" | "member" | "service";
  };

  export function requireIdentity(request: Request | Headers): Promise<Response | VerifiedIdentity>;
  export function getIdentity(request: Request | Headers): Promise<
    { verified: false; reason: string } | VerifiedIdentity
  >;
  export function requireTeamRole(
    identity: VerifiedIdentity,
    roles: Array<"admin" | "member" | "service">,
  ): Response | VerifiedIdentity;
}
