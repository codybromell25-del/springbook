import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient, onlineManager } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import * as Network from "expo-network";
import { useEffect, type PropsWithChildren } from "react";

/**
 * Offline-first read cache: every query result is persisted to AsyncStorage so
 * class plans and the library open instantly with no wifi. Mutations are queued
 * by React Query and retried when the network returns.
 * (PowerSync can replace this layer later without touching screens.)
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 60 * 24 * 30, // keep cached data for 30 days
      staleTime: 1000 * 30,
      retry: 2,
      networkMode: "offlineFirst",
    },
    mutations: {
      networkMode: "offlineFirst",
      retry: 3,
    },
  },
});

const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: "springnotes-query-cache" });

export function QueryProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    // Tell React Query about connectivity so queued mutations resume.
    const sub = Network.addNetworkStateListener((state) => {
      onlineManager.setOnline(Boolean(state.isConnected && state.isInternetReachable !== false));
    });
    return () => sub.remove();
  }, []);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: 1000 * 60 * 60 * 24 * 30 }}
      onSuccess={() => queryClient.resumePausedMutations()}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
