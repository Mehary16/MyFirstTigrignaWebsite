import type { ProfileRow } from './roleAuth';

export type { ProfileRow };

export {
  getAdminEmail,
  getUserRole,
  isTeacherEmail,
  isTeacherUser,
  normalizeRole,
  resolveRoleFromAuth,
  syncUserRole
} from './roleAuth';

export function isStudentSuspended(profile: Pick<ProfileRow, 'is_active'> | null | undefined) {
  return profile?.is_active === false;
}
