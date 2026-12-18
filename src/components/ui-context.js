import { createContext, useContext } from 'react';

export const UIContext = createContext(null);

/** { openTask, openCategory, openActionSheet, showToast } */
export const useUI = () => useContext(UIContext);
