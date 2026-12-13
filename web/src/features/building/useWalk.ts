import { onBeforeUnmount, onMounted, ref } from "vue";
import { views, type View } from "./view";
import { walk } from "./walk";

export function useWalk(render: (view: View, angle: number) => void) {
  const paused = ref(false);
  const sensitivity = ref(4);
  let player = walk(views[0]!);
  const prompt = ref(player.prompt());
  let drag: PointerEvent | undefined;
  let frame = 0,
    previous = 0;
  function paint() {
    prompt.value = player.prompt();
    render(player.pose, player.angle);
  }
  function advance(time: number) {
    frame = 0;
    const elapsed = Math.max(0, Math.min((time - previous) / 1000, 0.5));
    previous = time;
    if (player.tick(elapsed)) {
      paint();
      frame = requestAnimationFrame(advance);
    }
  }
  function wake() {
    if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(advance);
    }
  }
  function release() {
    cancelAnimationFrame(frame);
    frame = 0;
    player.keys.clear();
    drag = undefined;
  }
  function pause() {
    release();
    paused.value = true;
  }
  function resume() {
    paused.value = false;
    wake();
  }
  function teleport(index: number) {
    release();
    player = walk(views[index]!);
    paused.value = false;
    paint();
  }
  function interact() {
    player.interact();
    prompt.value = player.prompt();
    wake();
  }
  function down(event: KeyboardEvent) {
    if (event.code === "Escape") {
      pause();
      return;
    }
    if (
      paused.value ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.target instanceof HTMLInputElement
    )
      return;
    if (event.code === "KeyE" && !event.repeat) {
      interact();
      return;
    }
    if (
      ![
        "KeyW",
        "KeyS",
        "KeyA",
        "KeyD",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
      ].includes(event.code)
    )
      return;
    event.preventDefault();
    player.keys.add(event.code);
    wake();
  }
  function up(event: KeyboardEvent) {
    player.keys.delete(event.code);
  }
  function start(event: PointerEvent) {
    if (paused.value) return;
    drag = event;
  }
  function stop() {
    drag = undefined;
  }
  function move(event: PointerEvent) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const factor = sensitivity.value * 0.001;
    player.look(
      (drag.clientX - event.clientX) * factor,
      (drag.clientY - event.clientY) * factor,
    );
    drag = event;
    paint();
  }
  onMounted(() => {
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", pause);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  });
  onBeforeUnmount(() => {
    release();
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", pause);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
  });
  return {
    paused,
    sensitivity,
    prompt,
    pause,
    resume,
    teleport,
    interact,
    start,
  };
}
