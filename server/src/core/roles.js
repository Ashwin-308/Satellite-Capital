/**
 * THE role registry. To add a new kind of user, add an entry here, then
 * (optionally) add routes in a module and a page set on the client.
 * Permissions are plain strings checked by auth.requirePerm('...').
 */
export const ROLES = {
  farmer: {
    label: 'Farmer',
    selfSignup: true, // can create their own account with phone + OTP
    permissions: ['plot:own', 'consent:own', 'application:create', 'application:read:own'],
  },
  lender: {
    label: 'Lender',
    permissions: ['application:read:all', 'application:decide', 'task:read'],
  },
  agent: {
    label: 'Field agent',
    permissions: ['task:work', 'task:read'],
  },
  admin: {
    label: 'Admin',
    permissions: ['user:manage', 'audit:read', 'application:read:all', 'task:read'],
  },
};

export const can = (role, permission) => Boolean(ROLES[role]?.permissions.includes(permission));
