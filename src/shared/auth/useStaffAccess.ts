import { useOutletContext } from 'react-router-dom';

export interface StaffAccess {
  canManage: boolean;
  canUpdateShipment: boolean;
}

export function useStaffAccess() {
  return useOutletContext<StaffAccess>();
}
