// Skills as a wind chime: one glass tube on a thread for every skill, and its name at the lower end.
// Flying past, the hand and a press set the tubes swinging.
import * as THREE from "three";
import { make } from "../../entryElement.js";
import { hand, reach } from "../hand.js";
import { clamp, hash, smooth, still } from "../motion.js";
import { tallScreen } from "../stage.js";
import { wireMaterial } from "../tree.js";

const TOP = tallScreen ? 1.9 : 1.5; // where the threads end, far above the picture
const TUBE = tallScreen ? 0.015 : 0.03;
const THREAD = tallScreen ? 0.0028 : 0.0042;
const STEP = tallScreen ? 0.034 : 0.085; // every name starts a little further left than the one above
const BACK = -0.05;

export const place = () => ({});

// Turns the skills into a real list, so every skill can have its own tube.
export function prepareText(entry, element, i, { px }) {
  element.classList.add("chime");
  const old = element.querySelector(".stack, .tags");
  const list = make("ul", "tags");
  entry.stack.forEach((skill, row) => {
    const item = make("li", "", skill);
    item.style.marginLeft = `${(STEP * (entry.stack.length - 1 - row)) / px}px`;
    list.append(item);
  });
  old.replaceWith(list);
}

const tubeGeometry = () =>
  new THREE.LatheGeometry(
    new THREE.CatmullRomCurve3(
      [
        [0, 0],
        [0.6, 0],
        [0.95, -0.004],
        [1, -0.02],
        [1, -0.5],
        [1, -0.98],
        [0.95, -0.996],
        [0.6, -1],
        [0, -1],
      ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
      false,
      "centripetal"
    )
      .getPoints(90)
      .map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y)),
    28
  );

// Where the names stand on the sheet: the left edge and the middle of each line
function placesOfNames({ element, w }) {
  const px = w / element.offsetWidth;
  return [...element.querySelectorAll(".tags li")].map((item) => ({
    left: (item.offsetLeft - element.offsetWidth / 2) * px,
    y: (element.offsetHeight / 2 - item.offsetTop - item.offsetHeight / 2) * px,
  }));
}

export const drifting = { drops: false, pieces: true };

export function furnish(part) {
  // On a phone the tubes hang right below the title, and would show it a second time.
  if (tallScreen) for (const { letters } of part.stops) letters.children[0].visible = false;

  const geometry = tubeGeometry();
  const threadGeometry = new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, -0.5, 0);
  const onSheet = (stop, x, y) => new THREE.Vector3(x, y, BACK).applyQuaternion(stop.turn).add(stop.at);

  const chimes = part.stops.flatMap((stop, i) => {
    const names = placesOfNames(stop);
    const top = tallScreen ? names[0].y + 0.1 : Math.max(names[0].y + 0.16, 0.62);
    return names.map(({ left, y }, row) => {
      const x = left - (tallScreen ? 0.026 : 0.055);
      const length = top - (y - 0.03);
      const thread = new THREE.Mesh(threadGeometry, wireMaterial);
      thread.scale.set(THREAD, TOP - top, THREAD);
      const tube = new THREE.Mesh(geometry, part.glass);
      tube.position.y = top - TOP;
      tube.scale.set(TUBE, length, TUBE);
      const group = new THREE.Group().add(thread, tube);
      part.space.add(group);
      return {
        group,
        tube,
        stop,
        i,
        x,
        order: row / names.length,
        row,
        heart: onSheet(stop, x, top - length / 2), // where the hand has to be to push it
        pull: 2.1 + 0.5 * hash(row + i * 3),
        roll: 0,
        rollSpeed: 0,
        pitch: 0,
        pitchSpeed: 0,
      };
    });
  });

  const toHand = new THREE.Vector3();
  const sideways = new THREE.Vector3(0, 0, 1);
  const forwards = new THREE.Vector3(1, 0, 0);
  const upright = new THREE.Vector3(0, 1, 0);
  const turn = new THREE.Quaternion();
  let last = 0;

  // Every tube is a pendulum.
  function swing(chime, { t, dt, passing }) {
    toHand.copy(chime.heart).sub(reach.from.value);
    toHand.addScaledVector(reach.direction.value, -toHand.dot(reach.direction.value));
    const near = Math.exp(-toHand.lengthSq() / 0.012) * hand.on;
    const back = chime.pull * chime.pull * 2.2;
    const breeze = Math.sin(t * 0.8 + chime.row * 0.6 + chime.i) * 0.03;
    chime.rollSpeed +=
      (-chime.roll * back - chime.rollSpeed * 0.75 + hand.vx * near * 1.5 + breeze) * dt;
    chime.pitchSpeed +=
      (-chime.pitch * back - chime.pitchSpeed * 0.75 + passing * 0.5 * (1 + 0.3 * hash(chime.row)) +
        hand.vy * near * 0.6) *
      dt;
    if (hand.press && near > 0.3) chime.rollSpeed += 0.9;
    chime.roll = clamp(chime.roll + chime.rollSpeed * dt, -0.5, 0.5);
    chime.pitch = clamp(chime.pitch + chime.pitchSpeed * dt, -0.4, 0.4);
  }

  return {
    update(at, { t, dt }) {
      const passing = clamp((at - last) / Math.max(dt, 0.008), -2, 2);
      last = at;
      for (const chime of chimes) {
        const { group, tube, stop, i, x, order } = chime;
        const ahead = i - at;
        group.visible = Math.abs(ahead) < 1.2;
        if (!group.visible) {
          Object.assign(chime, { roll: 0, rollSpeed: 0, pitch: 0, pitchSpeed: 0 });
          continue;
        }
        if (!still) swing(chime, { t, dt: Math.min(dt, 0.04), passing });
        const here = Math.abs(ahead) < 0.5 ? 1 : 0;
        const down = still ? here : smooth(0.95 - 0.3 * order, 0.3 - 0.25 * order, ahead);
        group.quaternion
          .copy(stop.turn)
          .multiply(turn.setFromAxisAngle(sideways, chime.roll * 0.45))
          .multiply(turn.setFromAxisAngle(forwards, chime.pitch * 0.45));
        tube.quaternion.setFromAxisAngle(upright, still ? 0 : t * 0.12);
        group.position.copy(onSheet(stop, x, TOP + (1 - down) * 2.6));
      }
      return 0;
    },
  };
}
