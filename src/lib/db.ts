import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { WPPost, WPSite } from '../types/wordpress'

interface P2ReaderDB extends DBSchema {
  sites: {
    key: number
    value: WPSite & { cachedAt: number }
  }
  posts: {
    key: [number, number]
    value: WPPost & { cachedAt: number }
    indexes: {
      'by-site': number
      'by-date': string
    }
  }
  readState: {
    key: [number, number]
    value: { siteId: number; postId: number; readAt: number }
    indexes: {
      'by-site': number
    }
  }
}

let dbInstance: IDBPDatabase<P2ReaderDB> | null = null

export async function getDB(): Promise<IDBPDatabase<P2ReaderDB>> {
  if (dbInstance) return dbInstance

  dbInstance = await openDB<P2ReaderDB>('p2-reader', 1, {
    upgrade(db) {
      db.createObjectStore('sites', { keyPath: 'ID' })

      const postStore = db.createObjectStore('posts', {
        keyPath: ['site_ID', 'ID'],
      })
      postStore.createIndex('by-site', 'site_ID')
      postStore.createIndex('by-date', 'date')

      const readStore = db.createObjectStore('readState', {
        keyPath: ['siteId', 'postId'],
      })
      readStore.createIndex('by-site', 'siteId')
    },
  })

  return dbInstance
}

export async function cachePosts(posts: WPPost[]): Promise<void> {
  const db = await getDB()
  const tx = db.transaction('posts', 'readwrite')
  const now = Date.now()

  for (const post of posts) {
    await tx.store.put({ ...post, cachedAt: now })
  }

  await tx.done
}

export async function getCachedPostsForSite(
  siteId: number
): Promise<WPPost[]> {
  const db = await getDB()
  return db.getAllFromIndex('posts', 'by-site', siteId)
}

export async function markPostRead(
  siteId: number,
  postId: number
): Promise<void> {
  const db = await getDB()
  await db.put('readState', {
    siteId,
    postId,
    readAt: Date.now(),
  })
}

export async function isPostRead(
  siteId: number,
  postId: number
): Promise<boolean> {
  const db = await getDB()
  const state = await db.get('readState', [siteId, postId])
  return Boolean(state)
}

export async function getReadStatesForSite(
  siteId: number
): Promise<Set<number>> {
  const db = await getDB()
  const states = await db.getAllFromIndex('readState', 'by-site', siteId)
  return new Set(states.map((s) => s.postId))
}

/**
 * Mark all cached posts for a site as read.
 */
export async function markSitePostsRead(siteId: number): Promise<void> {
  const db = await getDB()
  const posts = await db.getAllFromIndex('posts', 'by-site', siteId)
  const tx = db.transaction('readState', 'readwrite')
  const now = Date.now()

  for (const post of posts) {
    await tx.store.put({ siteId, postId: post.ID, readAt: now })
  }

  await tx.done
}

/**
 * Mark a batch of specific posts as read.
 */
export async function markPostsReadBatch(
  items: Array<{ siteId: number; postId: number }>
): Promise<void> {
  const db = await getDB()
  const tx = db.transaction('readState', 'readwrite')
  const now = Date.now()

  for (const { siteId, postId } of items) {
    await tx.store.put({ siteId, postId, readAt: now })
  }

  await tx.done
}
