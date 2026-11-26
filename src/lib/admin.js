import { createContext, useContext } from 'react';

/** { me, can(minRole), counts, refreshCounts } for the signed-in admin. */
export const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);
