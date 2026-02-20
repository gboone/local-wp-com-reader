/// <reference types="vite/client" />

// CSS Modules
declare module '*.module.css' {
  const classes: { readonly [key: string]: string }
  export default classes
}

// Web Worker types for service worker
interface PeriodicSyncManager {
  register(tag: string, options?: { minInterval: number }): Promise<void>
}

declare interface ServiceWorkerRegistration {
  periodicSync: PeriodicSyncManager
}
