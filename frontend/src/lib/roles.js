export const ROLE_HOME = {
  citizen: '/dashboard/citizen',
  officer: '/dashboard/officer',
  sanitation_worker: '/dashboard/sanitation-worker',
  commissioner: '/dashboard/commissioner',
  admin: '/dashboard/admin',
};

export function getRoleHome(role) {
  return ROLE_HOME[role] || ROLE_HOME.citizen;
}
