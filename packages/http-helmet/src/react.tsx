import * as React from "react"

const NonceContext = React.createContext<string | undefined>(undefined)

/** @inline */
type NonceProviderProps = {
  nonce: string
  children: React.ReactNode
}

/**
 * @example
 * ```tsx
 * import { NonceProvider, useNonce } from "@mcansh/http-helmet/react"
 *
 * function Script() {
 *   return <script nonce={useNonce()} src="/app.js" />
 * }
 *
 * export function App({ nonce }: { nonce: string }) {
 *   return (
 *     <NonceProvider nonce={nonce}>
 *       <Script />
 *     </NonceProvider>
 *   )
 * }
 * ```
 */
export function NonceProvider({ nonce, children }: NonceProviderProps) {
  return <NonceContext.Provider value={nonce}>{children}</NonceContext.Provider>
}

/**
 * @example
 * ```tsx
 * import { useNonce } from "@mcansh/http-helmet/react"
 *
 * export function Theme() {
 *   let nonce = useNonce()
 *   return <style nonce={nonce}>{"body { color: navy }"}</style>
 * }
 * ```
 */
export function useNonce(): string | undefined {
  return React.useContext(NonceContext)
}
