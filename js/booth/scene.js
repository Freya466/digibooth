// Assembles a theme's landing scene: its room (from the theme pack) and the
// shared booth. Used by the live 3D landing and by tools/render-stills.html,
// so the phone images and the fallback match the 3D version exactly.
//
// layer: 'full'  – everything (3D view, fallback still)
//        'bg'    – room only (2.5D back layer)
//        'booth' – booth plus its floor shadow on transparent (2.5D front layer)

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildBooth } from './booth.js';
import * as helpers from './helpers.js';

export { THREE };

export async function buildLanding(renderer, theme, { layer = 'full' } = {}) {
  const roomModule = await import(new URL(`../../${theme.base}${theme.booth.room}`, import.meta.url).href);
  const room = await roomModule.buildRoom(THREE, { helpers, theme });
  const booth = await buildBooth(THREE, theme.booth);
  if (room.booth) {
    booth.group.position.fromArray(room.booth.position ?? [0, 0, 0]);
    booth.group.rotation.y = room.booth.rotationY ?? 0;
  }

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = room.environmentIntensity ?? 0.5;
  pmrem.dispose();

  scene.add(...room.lights);
  if (layer !== 'booth') scene.add(room.group);
  if (layer !== 'bg') scene.add(booth.group);
  if (layer === 'booth') {
    // An invisible floor that only shows the booth's shadow.
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.22 }));
    catcher.rotation.x = -Math.PI / 2;
    catcher.receiveShadow = true;
    scene.add(catcher);
  }
  scene.background = layer === 'booth' ? null : new THREE.Color(room.background ?? '#ffffff');

  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = room.exposure ?? 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // Portrait framing for tall screens, landscape otherwise.
  function makeCamera(aspect) {
    const preset = aspect < 1 ? room.cameras.portrait : room.cameras.landscape;
    const camera = new THREE.PerspectiveCamera(preset.fov, aspect, 0.1, 60);
    camera.position.fromArray(preset.position);
    const target = new THREE.Vector3().fromArray(preset.target);
    camera.lookAt(target);
    return { camera, target, preset };
  }

  return {
    scene,
    booth,
    room,
    makeCamera,
    dispose() {
      helpers.disposeTree(scene);
      envTarget.dispose();
    },
  };
}
