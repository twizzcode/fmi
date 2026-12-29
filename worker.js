import handler from "./.open-next/worker.js"
import { dbRequestContext } from "./lib/db/request-context"

export { DOQueueHandler } from "./.open-next/worker.js"

const worker = {
  async fetch(request, env, ctx) {
    const state = {}
    try {
      const response = await dbRequestContext.run(state, () => handler.fetch(request, env, ctx))
      if (!response.body) {
        ctx.waitUntil(Promise.resolve(state.close?.()))
        return response
      }
      const { readable, writable } = new TransformStream()
      ctx.waitUntil(response.body.pipeTo(writable).finally(() => state.close?.()))
      return new Response(readable, response)
    } catch (error) {
      ctx.waitUntil(Promise.resolve(state.close?.()))
      throw error
    }
  },
}

export default worker
