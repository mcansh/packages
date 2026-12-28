import { PassThrough } from "node:stream"

import {
  createNonce,
  createSecureHeaders,
  mergeHeaders,
} from "@mcansh/http-helmet"
import { NonceProvider } from "@mcansh/http-helmet/react"
import { createReadableStreamFromReadable } from "@react-router/node"
import { isbot } from "isbot"
import { renderToPipeableStream } from "react-dom/server"
import type { EntryContext, RouterContextProvider } from "react-router"
import { ServerRouter } from "react-router"

const ABORT_DELAY = 5_000

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  _loadContext: RouterContextProvider,
) {
  let callback = isbot(request.headers.get("User-Agent"))
    ? "onAllReady"
    : "onShellReady"

  let nonce = createNonce()
  let secureHeaders = createSecureHeaders({
    "Content-Security-Policy": {
      "default-src": ["'self'"],
      "script-src": ["'self'", `'nonce-${nonce}'`],
      "connect-src": [
        "'self'",
        ...(process.env.NODE_ENV === "development" ? ["ws:", ""] : []),
      ],
    },
    "Strict-Transport-Security": {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  })

  return new Promise((resolve, reject) => {
    let shellRendered = false
    let { pipe, abort } = renderToPipeableStream(
      <NonceProvider nonce={nonce}>
        <ServerRouter context={routerContext} url={request.url} nonce={nonce} />
      </NonceProvider>,
      {
        nonce,
        [callback]() {
          shellRendered = true
          let body = new PassThrough()
          let stream = createReadableStreamFromReadable(body)

          responseHeaders.set("Content-Type", "text/html")

          resolve(
            new Response(stream, {
              headers: mergeHeaders(responseHeaders, secureHeaders),
              status: responseStatusCode,
            }),
          )

          pipe(body)
        },
        onShellError(error) {
          reject(error)
        },
        onError(error) {
          responseStatusCode = 500
          if (shellRendered) {
            console.error(error)
          }
        },
      },
    )

    setTimeout(() => abort(), ABORT_DELAY)
  })
}
