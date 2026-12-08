/** Read a small JSON request body without buffering an unbounded upload. */
export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown | null> {
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) return null;
  if (!request.body) return null;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const deadline = Date.now() + 8000;

  try {
    while (true) {
      const readResult = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error('Request body read timed out.')),
            Math.max(0, deadline - Date.now()),
          );
        }),
      ]);
      if (timeout) clearTimeout(timeout);
      timeout = undefined;
      if (readResult.done) break;

      totalBytes += readResult.value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(readResult.value);
    }

    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    await reader.cancel().catch(() => undefined);
    return null;
  } finally {
    if (timeout) clearTimeout(timeout);
    reader.releaseLock();
  }
}
