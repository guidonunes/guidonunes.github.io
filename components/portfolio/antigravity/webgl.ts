export const contextOptions: WebGLContextAttributes = {
  alpha: true,
  premultipliedAlpha: true,
  antialias: false,
  depth: false,
  stencil: false,
  failIfMajorPerformanceCaveat: true,
  powerPreference: "low-power",
};

export function usesSoftwareRenderer(gl: WebGL2RenderingContext) {
  // Some browsers still expose software WebGL despite the context caveat flag.
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  return typeof renderer === "string" && /swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/i.test(renderer);
}
