import { Comment } from './Comment'
import type { CommentNode } from '../../types/app'
import styles from './CommentThread.module.css'

interface CommentThreadProps {
  nodes: CommentNode[]
  postUrl: string
  siteId: number
  depth?: number
}

export function CommentThread({ nodes, postUrl, siteId, depth = 0 }: CommentThreadProps) {
  return (
    <div className={`${styles.thread} ${depth > 0 ? styles.nested : ''}`}>
      {nodes.map((node) => (
        <div key={node.ID} className={styles.commentNode}>
          <Comment
            comment={node}
            postUrl={postUrl}
            siteId={siteId}
            depth={depth}
          />
          {node.children.length > 0 && (
            <CommentThread
              nodes={node.children}
              postUrl={postUrl}
              siteId={siteId}
              depth={depth + 1}
            />
          )}
        </div>
      ))}
    </div>
  )
}
