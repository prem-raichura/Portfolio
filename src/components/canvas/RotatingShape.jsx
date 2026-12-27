import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Icosahedron } from "@react-three/drei";

const vertexShader = `
  varying vec3 vNormal;
  void main() {
    vNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  precision mediump float;
  uniform float u_time;
  varying vec3 vNormal;

  vec3 rainbow(float t) {
    return vec3(
      0.5 + 0.5 * cos(6.28318 * (t)),
      0.5 + 0.5 * cos(6.28318 * (t + 0.333)),
      0.5 + 0.5 * cos(6.28318 * (t + 0.666))
    );
  }

  void main() {
    float timeFactor = u_time * 0.2;
    vec3 color = rainbow((vNormal.x + vNormal.y + vNormal.z) * 0.33 + timeFactor);
    gl_FragColor = vec4(color, 1.0);
  }
`;

const getScale = () => (window.innerWidth < 768 ? 1.5 : 1.8);

// The wireframe shape in the hero: it turns slowly, pulses and cycles through colours.
export default function RotatingShape() {
  const meshRef = useRef();
  const [scale, setScale] = useState(getScale);
  const uniforms = useMemo(() => ({ u_time: { value: 0 } }), []);

  useEffect(() => {
    const handleResize = () => setScale(getScale());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const time = state.clock.getElapsedTime();
    mesh.rotation.x += 0.001;
    mesh.rotation.y += 0.001;
    mesh.material.uniforms.u_time.value = time;
    mesh.scale.setScalar(scale + Math.sin(time) * 0.1);
  });

  return (
    <Icosahedron ref={meshRef} args={[1, 1]}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        wireframe
      />
    </Icosahedron>
  );
}
