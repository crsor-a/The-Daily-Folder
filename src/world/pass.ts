// The smallest possible "run this shader over a picture" helper.
import * as THREE from 'three';

export type Uniforms = Record<string, { value: any }>;
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const cam = new THREE.Camera();

export class Pass {
  readonly material: THREE.RawShaderMaterial;
  private mesh: THREE.Mesh;
  constructor(readonly gl: THREE.WebGLRenderer, fragment: string, readonly uniforms: Uniforms, opts: { vertex?: string; blending?: THREE.Blending; name?: string } = {}) {
    this.material = new THREE.RawShaderMaterial({
      name: opts.name ?? 'pass', glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, blending: opts.blending ?? THREE.NoBlending,
      vertexShader: opts.vertex ?? 'in vec3 position; out vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;\nin vec2 vUv;\nlayout(location = 0) out vec4 outColor;\n${fragment}`,
    });
    this.mesh = new THREE.Mesh(tri, this.material); this.mesh.frustumCulled = false;
  }
  run(target: THREE.WebGLRenderTarget | null, layer = 0) {
    this.gl.setRenderTarget(target, layer);
    this.gl.render(this.mesh, cam);
  }
  dispose() { this.material.dispose(); }
}

export function picture(w: number, h: number, o: THREE.RenderTargetOptions = {}): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o });
}
