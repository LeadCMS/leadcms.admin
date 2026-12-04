import { useEffect, useRef } from "react";

const isMacPlatform = () => {
  if (typeof navigator === "undefined") {
    return false;
  }
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || navigator.userAgent || "";
  return /mac/i.test(platform);
};

export const useSaveShortcut = (onSave: () => void, enabled = true) => {
  const onSaveRef = useRef(onSave);
  useEffect(() => {
    onSaveRef.current = onSave;
  });

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    let saveTimer: ReturnType<typeof setTimeout> | undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      const modifierPressed = isMacPlatform() ? event.metaKey : event.ctrlKey;
      if (!modifierPressed) {
        return;
      }
      if (event.key.toLowerCase() !== "s") {
        return;
      }
      event.preventDefault();
      // Blur first so inputs commit pending text (e.g. a typed tag), then save
      // on the next tick, after React applied that update, with the newest onSave.
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      saveTimer = setTimeout(() => onSaveRef.current(), 0);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(saveTimer);
    };
  }, [enabled]);
};
