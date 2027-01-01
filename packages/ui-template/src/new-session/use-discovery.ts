import type { DiscoveredRepo, ReposDiscoverResult } from "@agentcontrol/protocol";
import { useEffect, useState } from "react";

export type Discovery = { loading: boolean; repos: readonly DiscoveredRepo[]; truncated: boolean };

/**
 * Starts looking for repositories on the workspace's machine when the dialog shows, once. A
 * failed search reads as "nothing found": the repositories the app knows are still offered.
 */
export function useDiscovery(discover: () => Promise<ReposDiscoverResult | undefined>): Discovery {
  const [found, setFound] = useState<Discovery>({ loading: true, repos: [], truncated: false });
  useEffect(() => {
    let wanted = true;
    void discover().then((result) => {
      if (wanted)
        setFound({
          loading: false,
          repos: result?.repos ?? [],
          truncated: result?.truncated === true,
        });
    });
    return () => {
      wanted = false;
    };
    // Only on mount: the dialog form is created anew for each workspace.
  }, []);
  return found;
}
