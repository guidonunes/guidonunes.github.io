import { contextOptions, usesSoftwareRenderer } from "./webgl";

// On a cold browser, the first WebGL context can block while the driver starts.
try {
  const gl = new OffscreenCanvas(1, 1).getContext("webgl2", contextOptions);
  // A browser can support WebGL in the document even if the worker cannot create it.
  const supported = !gl || !usesSoftwareRenderer(gl);
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  self.postMessage(supported);
} catch {
  self.postMessage(true);
}
