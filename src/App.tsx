import { AppProvider } from "@/contexts/AppContext";

import { AppShell } from "@/components/layout/AppShell";
import { ErrorScreen } from "@/components/layout/ErrorScreen";

export default function App() {
  return (
    <ErrorScreen>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorScreen>
  );
}
