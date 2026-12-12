import { createContext, useContext } from 'react';

/** True when a page renders inside the /deck window, where the deck's own navigation replaces in-page back links and project lists. */
export const EmbeddedContext = createContext(false);
export const useEmbedded = () => useContext(EmbeddedContext);
