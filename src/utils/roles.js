// utils/roles.js
// How each staff role is shown. The rules for what a role may DO live on the server
// (backend/config/permissions.js); this file is only about labels and colours.

// "tone" picks the colour of the role pill (see StatusPill)
export const ROLES = {
  owner: { label: 'Owner', tone: 'orange' },
  manager: { label: 'Manager', tone: 'blue' },
  cashier: { label: 'Cashier', tone: 'green' },
};

export function roleLabel(role) {
  return ROLES[role] ? ROLES[role].label : role;
}
