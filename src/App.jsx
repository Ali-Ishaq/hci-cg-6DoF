import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const ROTATION_STEP_DEG = 5;
const TRANSLATION_STEP = 0.2;

function App() {
  const mountRef = useRef(null);
  const cubeRef = useRef(null);

  const positionRef = useRef(new THREE.Vector3(0, 0, 0));
  const rotationRef = useRef(new THREE.Euler(0, 0, 0));

  const [pose, setPose] = useState({
    position: { x: 0, y: 0, z: 0 },
    rotationDeg: { x: 0, y: 0, z: 0 },
  });

  useEffect(() => {
    if (!mountRef.current) {
      return undefined;
    }

    // 1. Scene setup — renderer, camera, scene, lights, axes helper, grid
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0f172a");

    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      100,
    );
    camera.position.set(5, 4, 6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    mountRef.current.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.9);
    directionalLight.position.set(4, 6, 3);
    scene.add(ambientLight, directionalLight);

    const gridHelper = new THREE.GridHelper(20, 20, 0x64748b, 0x334155);
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.45;
    scene.add(gridHelper);

    const axesHelper = new THREE.AxesHelper(3);
    scene.add(axesHelper);

    // 2. Cube creation — geometry, material, mesh, add to scene
    const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
    const cubeMaterial = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.1,
      roughness: 0.55,
    });
    const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
    cube.position.copy(positionRef.current);
    cube.rotation.copy(rotationRef.current);
    cubeRef.current = cube;
    scene.add(cube);

    const syncPoseToUi = () => {
      if (!cubeRef.current) {
        return;
      }

      positionRef.current.copy(cubeRef.current.position);
      rotationRef.current.copy(cubeRef.current.rotation);

      setPose({
        position: {
          x: positionRef.current.x,
          y: positionRef.current.y,
          z: positionRef.current.z,
        },
        rotationDeg: {
          x: THREE.MathUtils.radToDeg(rotationRef.current.x),
          y: THREE.MathUtils.radToDeg(rotationRef.current.y),
          z: THREE.MathUtils.radToDeg(rotationRef.current.z),
        },
      });
    };

    syncPoseToUi();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    // 3. Key event handler — keydown listener, rotation and translation logic
    const rotationStepRad = THREE.MathUtils.degToRad(ROTATION_STEP_DEG);

    const handleKeyDown = (event) => {
      let changed = false;
      const key = event.key;
      const lowerKey = key.toLowerCase();

      if (key.startsWith("Arrow")) {
        event.preventDefault();
      }

      const cubeMesh = cubeRef.current;

      if (!cubeMesh) {
        return;
      }

      if (key === "x") {
        cubeMesh.rotation.x -= rotationStepRad;
        changed = true;
      } else if (key === "X") {
        cubeMesh.rotation.x += rotationStepRad;
        changed = true;
      } else if (key === "y") {
        cubeMesh.rotation.y -= rotationStepRad;
        changed = true;
      } else if (key === "Y") {
        cubeMesh.rotation.y += rotationStepRad;
        changed = true;
      } else if (key === "z") {
        cubeMesh.rotation.z -= rotationStepRad;
        changed = true;
      } else if (key === "Z") {
        cubeMesh.rotation.z += rotationStepRad;
        changed = true;
      } else if (key === "ArrowRight" || lowerKey === "d") {
        cubeMesh.position.x += TRANSLATION_STEP;
        changed = true;
      } else if (key === "ArrowLeft" || lowerKey === "a") {
        cubeMesh.position.x -= TRANSLATION_STEP;
        changed = true;
      } else if (key === "ArrowUp" || lowerKey === "f") {
        cubeMesh.position.y += TRANSLATION_STEP;
        changed = true;
      } else if (key === "ArrowDown" || lowerKey === "s") {
        cubeMesh.position.y -= TRANSLATION_STEP;
        changed = true;
      } else if (lowerKey === "u") {
        cubeMesh.position.z += TRANSLATION_STEP;
        changed = true;
      } else if (lowerKey === "j") {
        cubeMesh.position.z -= TRANSLATION_STEP;
        changed = true;
      } else if (lowerKey === "r") {
        cubeMesh.position.set(0, 0, 0);
        cubeMesh.rotation.set(0, 0, 0);
        changed = true;
      }

      if (!changed) {
        return;
      }

      cubeMesh.updateMatrix();
      cubeMesh.updateMatrixWorld(true);
      renderer.render(scene, camera);
      syncPoseToUi();
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("keydown", handleKeyDown);

    // 4. Animation loop — renders scene every frame
    let animationFrameId = 0;

    const animate = () => {
      animationFrameId = window.requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };

    animate();

    // 6. Cleanup — remove listeners, cancel animation, dispose renderer/resources
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("keydown", handleKeyDown);
      window.cancelAnimationFrame(animationFrameId);

      scene.traverse((object) => {
        if (object.geometry) {
          object.geometry.dispose();
        }

        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach((material) => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      });

      renderer.dispose();

      if (mountRef.current?.contains(renderer.domElement)) {
        mountRef.current.removeChild(renderer.domElement);
      }

      cubeRef.current = null;
    };
  }, []);

  // 5. UI overlay — live cube position/rotation and keyboard legend
  const positionText = {
    x: pose.position.x.toFixed(2),
    y: pose.position.y.toFixed(2),
    z: pose.position.z.toFixed(2),
  };

  const rotationText = {
    x: pose.rotationDeg.x.toFixed(1),
    y: pose.rotationDeg.y.toFixed(1),
    z: pose.rotationDeg.z.toFixed(1),
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <div ref={mountRef} className="absolute inset-0" />

      <aside className="absolute left-4 top-4 z-10 w-88 rounded-xl border border-slate-200/20 bg-slate-900/75 p-4 text-slate-100 shadow-2xl backdrop-blur-sm">
        <h1 className="text-lg font-semibold tracking-wide">6DoF Cube Demo</h1>

        <div className="mt-3 space-y-2 text-sm">
          <p>
            Position: x={positionText.x}, y={positionText.y}, z={positionText.z}
          </p>
          <p>
            Rotation (deg): x={rotationText.x}, y={rotationText.y}, z=
            {rotationText.z}
          </p>
        </div>

        <div className="mt-4 border-t border-slate-200/20 pt-3 text-sm leading-6 text-slate-200">
          <p className="font-semibold">Keyboard Legend</p>
          <p>x / Shift+x: rotate -X / +X</p>
          <p>y / Shift+y: rotate -Y / +Y</p>
          <p>z / Shift+z: rotate -Z / +Z</p>
          <p>Right or D: +X, Left or A: -X</p>
          <p>Up or F: +Y, Down or S: -Y</p>
          <p>U: +Z, J: -Z</p>
          <p>R: reset position and rotation</p>
        </div>
      </aside>
    </div>
  );
}

export default App;
