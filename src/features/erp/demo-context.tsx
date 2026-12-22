import { createContext, useContext, useState, type Dispatch, type SetStateAction, type ReactNode } from 'react';
import { DEMO, type ERPData } from './model';
import { startDemoCirculation } from './demo-circulation';

const DemoERPContext = createContext<{ data: ERPData; setData: Dispatch<SetStateAction<ERPData>> } | null>(null);
/** One temporary sample across all demo pages; never stores real ERP data or credentials. */
export function DemoERPProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(() => startDemoCirculation(DEMO));
  return <DemoERPContext.Provider value={{ data, setData }}>{children}</DemoERPContext.Provider>;
}
export const useDemoERP = () => useContext(DemoERPContext);
