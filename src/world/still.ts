// The sun's shadow of things that never move is drawn once and kept, and each frame only adds the shadows of whatever does move.
// Off until something in the scene says `userData.still = true` (places loaded with `split` do), so nothing else is touched. The shadow comes out the same.
import * as THREE from 'three';

const STILL = 10, MOVES = 11;   // layers: which half of the scene a shadow pass is drawing
export class StillShadow {
  /** Whether anything has asked for this yet. */ on = false; /** The still things have changed: draw them again. */ stale = true; /** The same for the shelter from rain. */ bare = true;
  private kept: THREE.WebGLRenderTarget | null = null; private was = new THREE.Matrix4(); private readonly all: THREE.WebGLShadowMap['render'];
  constructor(private gl: THREE.WebGLRenderer, private key: THREE.DirectionalLight) { this.all = gl.shadowMap.render; gl.shadowMap.render = (lights, scene, camera) => this.draw(lights, scene, camera); }
  /** Everything in the scene goes through here once. */
  sort(o: THREE.Object3D) { if (o.userData.still) { this.on = true; this.stale = this.bare = true; o.layers.enable(STILL); } else o.layers.enable(MOVES); }
  /** Another place is on screen. */
  changed() { this.stale = this.bare = true; }
  static readonly layer = STILL;
  private draw(lights: THREE.Light[], scene: THREE.Scene, camera: THREE.Camera) {
    const { gl, key } = this, s = key.shadow, go = (l: THREE.Light[]) => this.all.call(gl.shadowMap, l, scene, camera); if (!this.on || !s.needsUpdate || !lights.includes(key)) { go(lights); return; }
    const rest = lights.filter((l) => l !== key), cam = s.camera; if (rest.length) go(rest); key.updateMatrixWorld(); s.updateMatrices(key); const same = this.was.equals(s.matrix) && !!s.map && this.kept?.width === s.mapSize.x;
    if (this.stale || !same) {
      this.stale = false; this.was.copy(s.matrix); s.needsUpdate = true; cam.layers.set(STILL); go([key]); const n = s.mapSize.x, map = s.map!; if (this.kept?.width !== n) { this.drop(); const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.format = map.depthTexture!.format as THREE.DepthTexturePixelFormat; this.kept = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, generateMipmaps: false }); gl.initRenderTarget(this.kept); }
      gl.copyTextureToTexture(map.depthTexture!, this.kept!.depthTexture!); 
    }
    // The next pass would begin by wiping the map clean. It begins from the kept shadow instead
    const wipe = gl.clear; gl.clear = () => { gl.copyTextureToTexture(this.kept!.depthTexture!, s.map!.depthTexture!); gl.setRenderTarget(s.map as THREE.WebGLRenderTarget); }; s.needsUpdate = true; cam.layers.set(MOVES); try { go([key]); } finally { gl.clear = wipe; cam.layers.set(0); }
  }
  private drop() { this.kept?.depthTexture?.dispose(); this.kept?.dispose(); this.kept = null; }
  dispose() { this.drop(); }
}
